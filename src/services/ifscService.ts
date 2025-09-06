import { RedisClientType } from 'redis';
import axios, { AxiosResponse } from 'axios';
import { IfscModel } from '../models/Ifsc';
import { config } from 'dotenv';

config();

const CACHE_TTL = parseInt(process.env.CACHE_TTL || '300');
const DATA_EXPIRY_DAYS = parseInt(process.env.DATA_EXPIRY_DAYS || '7');
const RAZORPAY_BASE_URL = process.env.RAZORPAY_IFSC_BASE_URL || 'https://ifsc.razorpay.com';

// Interface for IFSC data structure
export interface IfscData {
    ifsc: string;
    bank: string;
    branch: string;
    address: string;
    contact: string;
    city: string;
    district: string;
    state: string;
    lastUpdated: Date;
}

// Interface for external API response
interface RazorpayIfscResponse {
    IFSC: string;
    BANK: string;
    BRANCH: string;
    ADDRESS: string;
    CONTACT: string;
    CITY: string;
    DISTRICT: string;
    STATE: string;
}

// Abstract class for IFSC providers (for extensibility)
abstract class IfscProvider {
    abstract fetchIfscDetails(ifsc: string): Promise<IfscData>;
}

// Razorpay IFSC provider implementation
class RazorpayIfscProvider extends IfscProvider {
    async fetchIfscDetails(ifsc: string): Promise<IfscData> {
        try {
            const url = `${RAZORPAY_BASE_URL}/${ifsc}`;
            console.log(`🌐 Fetching from external API: ${url}`);
            
            const response: AxiosResponse<RazorpayIfscResponse> = await axios.get(url, {
                timeout: 10000, // 10 second timeout
                headers: {
                    'User-Agent': 'IFSC-Service/1.0.0'
                }
            });

            if (!response.data || !response.data.IFSC) {
                throw new Error('Invalid response from external API');
            }

            return {
                ifsc: response.data.IFSC,
                bank: response.data.BANK || '',
                branch: response.data.BRANCH || '',
                address: response.data.ADDRESS || '',
                contact: response.data.CONTACT || '',
                city: response.data.CITY || '',
                district: response.data.DISTRICT || '',
                state: response.data.STATE || '',
                lastUpdated: new Date()
            };
        } catch (error: any) {
            if (error.response?.status === 404) {
                throw new Error(`IFSC code ${ifsc} not found`);
            } else if (error.code === 'ECONNABORTED') {
                throw new Error('External API timeout - please try again later');
            } else if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
                throw new Error('External API service unavailable');
            } else {
                throw new Error(`Failed to fetch IFSC details: ${error.message}`);
            }
        }
    }
}

// Service class for managing IFSC data
class IfscService {
    private provider: IfscProvider;

    constructor(provider: IfscProvider = new RazorpayIfscProvider()) {
        this.provider = provider;
    }

    async getIfscDetails(ifsc: string, redisClient: RedisClientType): Promise<IfscData> {
        // Check cache first
        const cached = await this.getFromCache(ifsc, redisClient);
        if (cached) {
            console.log(`💾 Cache hit for IFSC: ${ifsc}`);
            return cached;
        }

        // Check database
        const dbRecord = await this.getFromDatabase(ifsc);
        if (dbRecord && this.isDataValid(dbRecord)) {
            console.log(`🗄️ Database hit for IFSC: ${ifsc}`);
            await this.setCache(ifsc, dbRecord, redisClient);
            return dbRecord;
        }

        // Fetch from external API
        console.log(`🌐 Fetching fresh data for IFSC: ${ifsc}`);
        const freshData = await this.provider.fetchIfscDetails(ifsc);
        
        // Update database
        await this.updateDatabase(freshData);
        
        // Cache the fresh data
        await this.setCache(ifsc, freshData, redisClient);

        return freshData;
    }

    private async getFromCache(ifsc: string, redisClient: RedisClientType): Promise<IfscData | null> {
        try {
            const cached = await redisClient.get(ifsc);
            if (cached && typeof cached === 'string') {
                return JSON.parse(cached);
            }
        } catch (error) {
            console.warn(`⚠️ Cache read error for ${ifsc}:`, error);
        }
        return null;
    }

    private async getFromDatabase(ifsc: string): Promise<IfscData | null> {
        try {
            return await IfscModel.findOne({ ifsc });
        } catch (error) {
            console.warn(`⚠️ Database read error for ${ifsc}:`, error);
            return null;
        }
    }

    private isDataValid(record: IfscData): boolean {
        const now = new Date().getTime();
        const recordTime = new Date(record.lastUpdated).getTime();
        const expiryTime = DATA_EXPIRY_DAYS * 24 * 60 * 60 * 1000;
        
        return (now - recordTime) < expiryTime;
    }

    private async updateDatabase(data: IfscData): Promise<void> {
        try {
            await IfscModel.findOneAndUpdate(
                { ifsc: data.ifsc },
                data,
                { upsert: true, new: true }
            );
            console.log(`💾 Database updated for IFSC: ${data.ifsc}`);
        } catch (error) {
            console.error(`❌ Database update error for ${data.ifsc}:`, error);
            // Don't throw here - we still want to return the data even if DB update fails
        }
    }

    private async setCache(ifsc: string, data: IfscData, redisClient: RedisClientType): Promise<void> {
        try {
            await redisClient.set(ifsc, JSON.stringify(data), { EX: CACHE_TTL });
            console.log(`💾 Cached data for IFSC: ${ifsc}`);
        } catch (error) {
            console.warn(`⚠️ Cache write error for ${ifsc}:`, error);
            // Don't throw here - caching is not critical
        }
    }

    // Method to add new providers in the future
    setProvider(provider: IfscProvider): void {
        this.provider = provider;
    }
}

// Export the main function
export async function getIfscDetails(ifsc: string, redisClient: RedisClientType): Promise<IfscData> {
    const service = new IfscService();
    return await service.getIfscDetails(ifsc, redisClient);
}

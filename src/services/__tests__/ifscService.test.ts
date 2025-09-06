import { getIfscDetails } from '../ifscService';
import { IfscModel } from '../../models/Ifsc';
import axios from 'axios';

// Mock dependencies
jest.mock('axios');
jest.mock('../../models/Ifsc');
jest.mock('redis', () => ({
    createClient: jest.fn(() => ({
        get: jest.fn(),
        set: jest.fn(),
        connect: jest.fn(),
    })),
}));

const mockedAxios = axios as jest.Mocked<typeof axios>;
const mockedIfscModel = IfscModel as jest.Mocked<typeof IfscModel>;

describe('IFSC Service', () => {
    let mockRedisClient: any;

    beforeEach(() => {
        jest.clearAllMocks();
        mockRedisClient = {
            get: jest.fn(),
            set: jest.fn(),
        };
    });

    describe('getIfscDetails', () => {
        const validIfsc = 'HDFC0001234';
        const mockIfscData = {
            ifsc: 'HDFC0001234',
            bank: 'HDFC Bank',
            branch: 'Main Branch',
            address: '123 Main Street',
            contact: '9876543210',
            city: 'Mumbai',
            district: 'Mumbai',
            state: 'Maharashtra',
            lastUpdated: new Date(),
        };

        it('should return data from cache when available', async () => {
            // Arrange
            mockRedisClient.get.mockResolvedValue(JSON.stringify(mockIfscData));

            // Act
            const result = await getIfscDetails(validIfsc, mockRedisClient);

            // Assert
            expect(result).toEqual(mockIfscData);
            expect(mockRedisClient.get).toHaveBeenCalledWith(validIfsc);
            expect(mockedAxios.get).not.toHaveBeenCalled();
        });

        it('should return data from database when cache miss but DB has valid data', async () => {
            // Arrange
            mockRedisClient.get.mockResolvedValue(null);
            const dbRecord = { ...mockIfscData, lastUpdated: new Date() };
            mockedIfscModel.findOne.mockResolvedValue(dbRecord);

            // Act
            const result = await getIfscDetails(validIfsc, mockRedisClient);

            // Assert
            expect(result).toEqual(dbRecord);
            expect(mockRedisClient.set).toHaveBeenCalledWith(
                validIfsc,
                JSON.stringify(dbRecord),
                { EX: 300 }
            );
        });

        it('should fetch from external API when cache and DB miss', async () => {
            // Arrange
            mockRedisClient.get.mockResolvedValue(null);
            mockedIfscModel.findOne.mockResolvedValue(null);
            
            const externalApiResponse = {
                data: {
                    IFSC: 'HDFC0001234',
                    BANK: 'HDFC Bank',
                    BRANCH: 'Main Branch',
                    ADDRESS: '123 Main Street',
                    CONTACT: '9876543210',
                    CITY: 'Mumbai',
                    DISTRICT: 'Mumbai',
                    STATE: 'Maharashtra',
                },
            };
            mockedAxios.get.mockResolvedValue(externalApiResponse);
            mockedIfscModel.findOneAndUpdate.mockResolvedValue(mockIfscData);

            // Act
            const result = await getIfscDetails(validIfsc, mockRedisClient);

            // Assert
            expect(mockedAxios.get).toHaveBeenCalledWith(
                `https://ifsc.razorpay.com/${validIfsc}`,
                expect.objectContaining({
                    timeout: 10000,
                    headers: { 'User-Agent': 'IFSC-Service/1.0.0' },
                })
            );
            expect(mockedIfscModel.findOneAndUpdate).toHaveBeenCalled();
            expect(mockRedisClient.set).toHaveBeenCalled();
            expect(result.ifsc).toBe(validIfsc);
        });

        it('should throw error when external API returns 404', async () => {
            // Arrange
            mockRedisClient.get.mockResolvedValue(null);
            mockedIfscModel.findOne.mockResolvedValue(null);
            
            const error = {
                response: { status: 404 },
                message: 'Not Found',
            };
            mockedAxios.get.mockRejectedValue(error);

            // Act & Assert
            await expect(getIfscDetails(validIfsc, mockRedisClient)).rejects.toThrow(
                `IFSC code ${validIfsc} not found`
            );
        });

        it('should handle external API timeout gracefully', async () => {
            // Arrange
            mockRedisClient.get.mockResolvedValue(null);
            mockedIfscModel.findOne.mockResolvedValue(null);
            
            const timeoutError = {
                code: 'ECONNABORTED',
                message: 'timeout',
            };
            mockedAxios.get.mockRejectedValue(timeoutError);

            // Act & Assert
            await expect(getIfscDetails(validIfsc, mockRedisClient)).rejects.toThrow(
                'External API timeout - please try again later'
            );
        });

        it('should handle external API service unavailable', async () => {
            // Arrange
            mockRedisClient.get.mockResolvedValue(null);
            mockedIfscModel.findOne.mockResolvedValue(null);
            
            const connectionError = {
                code: 'ENOTFOUND',
                message: 'getaddrinfo ENOTFOUND',
            };
            mockedAxios.get.mockRejectedValue(connectionError);

            // Act & Assert
            await expect(getIfscDetails(validIfsc, mockRedisClient)).rejects.toThrow(
                'External API service unavailable'
            );
        });
    });
});

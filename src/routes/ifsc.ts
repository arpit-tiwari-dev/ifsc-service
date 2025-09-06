import { Router } from 'express';
import { getIfscDetails } from '../services/ifscService';
import { RedisClientType } from 'redis';
import { validateIfsc, sanitizeInput } from '../utils/validation';

export default function ifscRouter(redisClient: RedisClientType) {
    const router = Router();

    // Apply validation middleware
    router.use('/:ifsc', sanitizeInput, validateIfsc);

    /**
     * @route GET /api/ifsc/:ifsc
     * @desc Get IFSC details by code
     * @param {string} ifsc - IFSC code (e.g., HDFC0001234)
     * @returns {Object} IFSC details including bank, branch, address, etc.
     */
    router.get('/:ifsc', async (req, res) => {
        const ifsc = req.params.ifsc;
        
        try {
            console.log(`🔍 Fetching IFSC details for: ${ifsc}`);
            const data = await getIfscDetails(ifsc, redisClient);
            
            res.status(200).json({
                success: true,
                data: data,
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error(`❌ Error fetching IFSC ${ifsc}:`, error.message);
            
            // Handle specific error types
            if (error.message.includes('not found') || error.message.includes('404')) {
                res.status(404).json({
                    success: false,
                    error: 'IFSC not found',
                    message: `No details found for IFSC code: ${ifsc}`,
                    timestamp: new Date().toISOString()
                });
            } else if (error.message.includes('timeout') || error.message.includes('network')) {
                res.status(503).json({
                    success: false,
                    error: 'Service temporarily unavailable',
                    message: 'External IFSC service is currently unavailable. Please try again later.',
                    timestamp: new Date().toISOString()
                });
            } else {
                res.status(500).json({
                    success: false,
                    error: 'Internal server error',
                    message: 'An unexpected error occurred while fetching IFSC details',
                    timestamp: new Date().toISOString()
                });
            }
        }
    });

    /**
     * @route GET /api/ifsc
     * @desc Get API information and usage
     */
    router.get('/', (req, res) => {
        res.status(200).json({
            service: 'IFSC Details API',
            version: '1.0.0',
            description: 'Get Indian Financial System Code (IFSC) details',
            endpoints: {
                'GET /api/ifsc/:ifsc': {
                    description: 'Get IFSC details by code',
                    example: '/api/ifsc/HDFC0001234',
                    parameters: {
                        ifsc: {
                            type: 'string',
                            required: true,
                            format: '4 letters + 0 + 6 alphanumeric characters',
                            example: 'HDFC0001234'
                        }
                    }
                }
            },
            features: [
                'Database caching with configurable expiry',
                'Redis caching for improved performance',
                'Automatic data refresh from external APIs',
                'Input validation and sanitization',
                'Rate limiting and security headers'
            ]
        });
    });

    return router;
}

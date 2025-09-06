import { Request, Response, NextFunction } from 'express';

/**
 * Validates IFSC code format
 * IFSC format: 4 letters (bank code) + 0 + 6 characters (branch code)
 * Example: HDFC0001234
 */
export const validateIfsc = (req: Request, res: Response, next: NextFunction): void => {
    const { ifsc } = req.params;
    
    if (!ifsc) {
        res.status(400).json({
            error: 'IFSC code is required',
            message: 'Please provide a valid IFSC code in the URL path'
        });
        return;
    }
    
    // IFSC validation regex
    const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
    
    if (!ifscRegex.test(ifsc.toUpperCase())) {
        res.status(400).json({
            error: 'Invalid IFSC code format',
            message: 'IFSC code must be 11 characters long: 4 letters + 0 + 6 alphanumeric characters (e.g., HDFC0001234)',
            provided: ifsc
        });
        return;
    }
    
    // Convert to uppercase for consistency
    req.params.ifsc = ifsc.toUpperCase();
    next();
};

/**
 * Sanitizes input to prevent injection attacks
 */
export const sanitizeInput = (req: Request, res: Response, next: NextFunction): void => {
    // Sanitize IFSC parameter
    if (req.params.ifsc) {
        req.params.ifsc = req.params.ifsc.replace(/[^A-Z0-9]/gi, '').toUpperCase();
    }
    
    next();
};

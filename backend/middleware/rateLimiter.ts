import rateLimit from 'express-rate-limit';

// rate limit for basic requests
export const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 50,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message: 'Too many requests, please try again later'}
});

// rate limit for authentication
export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    skipSuccessfulRequests: true,
    message: { message: 'Too many authentication attempts, please try again in 15 minutes.'}
});

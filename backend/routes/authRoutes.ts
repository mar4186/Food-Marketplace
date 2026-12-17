import express from 'express';
import { apiLimiter, authLimiter } from '../middleware/rateLimiter.js';
import { verifyToken, verifyResetToken } from '../middleware/authMiddleware.js';
import { forgotPassword, login, me, protectedRoute, register, resetPassword, verifyOtp } from '../controllers/authController.js';

const router = express.Router();

// Retrieve user's name
router.get('/me', apiLimiter, verifyToken, me);

// login validation
router.post('/login', authLimiter, login);

// Register account
router.post('/register', authLimiter, register);

// forgot password
router.post('/forgot-password', authLimiter, forgotPassword);

// verification code
router.post('/verify-otp', authLimiter, verifyOtp);

// reset password
router.post('/reset-password', authLimiter, verifyResetToken, resetPassword);

// Protected route
router.get('/protected', apiLimiter, verifyToken, protectedRoute);

export default router;
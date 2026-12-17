import express from 'express';
import { authLimiter } from '../middleware/rateLimiter.js';
import { verifyToken } from '../middleware/authMiddleware.js';
import { addToBalance, getCurrentBalance } from '../controllers/walletController.js';

const router = express.Router();

// get current balance
router.get('/current-balance', authLimiter, verifyToken, getCurrentBalance);

// add funds to balance
router.post('/add-balance', authLimiter, verifyToken, addToBalance);

export default router;
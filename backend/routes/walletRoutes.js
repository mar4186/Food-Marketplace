import express from 'express';
import db from '../config/db.js';
import bcrypt from "bcrypt";
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import { apiLimiter, authLimiter } from '../middleware/rateLimiter.js';
import { verifyToken, verifyResetToken } from '../middleware/authMiddleware.js';

dotenv.config();
const router = express.Router();

// get current balance
router.get('/current-balance', authLimiter, verifyToken, async (req, res) => {
    try{
        const userId = req.user.user_id;

        const currentBalanceQuery = 'SELECT balance FROM wallets WHERE user_id = ?'
        const [balanceData] = await db.query(currentBalanceQuery, [userId]);

        if(balanceData.length === 0){
            console.error('User not found');
            return res.status(404).json({ message: 'Wallet not found'});
        }

        console.log('Balance retrieved');
        res.status(200).json({
            balance: balanceData[0].balance
        });
    }
    catch(err){
        console.error('Database error: ', err);
        res.status(500).json({ message: 'Unable to retrieve current balance'});
    }
});

// add funds to balance
router.post('/add-balance', authLimiter, verifyToken, async (req, res) => {
    
})

export default router;
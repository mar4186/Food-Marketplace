import express from 'express';
import type { RowDataPacket } from 'mysql2';
import type { Wallet } from '../types/wallet.js';
import db from '../config/db.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();

// get current balance
router.get('/current-balance', authLimiter, verifyToken, async (req, res) => {
    try{
        const userId = req.user.user_id;

        const currentBalanceQuery = `
        SELECT balance 
        FROM wallets 
        WHERE user_id = ?
        `;

        const [balanceData] = await db.query<(Pick<Wallet, 'balance'> & RowDataPacket)[]>(currentBalanceQuery, [userId]);

        const wallet = balanceData[0];

        if(!wallet){
            console.error('User not found');
            return res.status(404).json({ message: 'Wallet not found'});
        }

        console.log('Balance retrieved');

        res.status(200).json({
            balance: wallet.balance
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
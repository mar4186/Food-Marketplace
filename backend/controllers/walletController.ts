import type {Request, Response} from 'express';
import type { RowDataPacket } from 'mysql2';
import type { Wallet } from '../types/wallet.js';
import db from '../config/db.js';

export const getCurrentBalance = async (req: Request, res: Response): Promise<void> => {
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
            res.status(404).json({ message: 'Wallet not found'});
            return;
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
}

export const addToBalance = async (req: Request, res: Response): Promise<void> => {
    
}
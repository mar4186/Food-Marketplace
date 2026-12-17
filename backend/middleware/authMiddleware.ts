import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';
import { env } from '../config/env.js';
import type { AuthenticatedUser, ResetTokenUser } from '../types/user.js';

// authentication middleware for jwt
export const verifyToken = (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if(!token){
        return res.status(401).json({ message: 'Access token required' });
    }

    jwt.verify(token, env.ACCESS_TOKEN_SECRET, (err, user) => {
        if(err){
            return res.status(403).json({ message: 'Invalid or expired token.'});
        }

        req.user = user as AuthenticatedUser;
        next();
    });
}

export const verifyResetToken = (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers['authorization'];

    const resetToken = authHeader && authHeader.split(' ')[1];

    if(!resetToken){
        return res.status(401).json({ message: 'Reset token required'});
    }

    jwt.verify(resetToken, env.RESET_TOKEN_SECRET, (err, user) => {
        if(err || !user || typeof user === 'string'){
            return res.status(403).json({ message: 'Invalid or expired token'});
        }

        if(user.purpose !== 'password-reset' || !('purpose' in user)){
            return res.status(403).json({ message: 'Invalid reset token'});
        }

        req.user = user as ResetTokenUser;
        next();
    })
}
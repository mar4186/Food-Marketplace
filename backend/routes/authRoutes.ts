import express from 'express';
import db from '../config/db.js';
import bcrypt from "bcrypt";
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { apiLimiter, authLimiter } from '../middleware/rateLimiter.js';
import { verifyToken, verifyResetToken } from '../middleware/authMiddleware.js';
import { env } from '../config/env.js';
import type { UserRow, LoginRequest, RegisterRequest, ForgotPasswordRequest, ResetPasswordRequest } from '../types/user.js';
import type { VerifyOTPRequest, UserIdRow, OTPRow } from '../types/auth.js';
import type { RowDataPacket } from 'mysql2';
import type { Request, Response } from 'express';
import type { ResultSetHeader } from 'mysql2';
import transporter from '../utils/email.js';

const router = express.Router();

interface UserNameRow extends RowDataPacket{
    first_name: string,
    last_name: string
}

// Retrieve user's name
router.get('/me', apiLimiter, verifyToken, async (req, res) => {
    try{
        if(!req.user){
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const userId = req.user.user_id;

        const nameQuery = `
        SELECT first_name, last_name 
        FROM users 
        WHERE user_id = ?`;

        const [nameData] = await db.query<UserNameRow[]>(nameQuery, [userId]);

        const user = nameData[0];

        if(!user){
            return res.status(404).json({ message: 'User not found'});
        }

        res.status(200).json({ 
            firstName: user.first_name, 
            lastName: user.last_name 
        });
    }
    catch(err){
        console.error('Database error: ', err);
        res.status(500).json({ message: 'Unable to retrieve name'});
    }
});

// login validation
router.post('/login', authLimiter, async (req: Request<{}, {}, LoginRequest>, res: Response) => {
    try{
        const username = req.body.username;
        const password = req.body.password;

        if(!username){
            return res.status(400).json({ message: 'Username is required'});
        }
        else if(!password){
            return res.status(400).json({ message: 'Password is required'});
        }

        const loginQuery = `
        SELECT * 
        FROM users 
        WHERE username = ?`;

        const [loginData] = await db.query<(UserRow & RowDataPacket)[]>(loginQuery, [username]);

        const user = loginData[0];

        if(!user){
            return res.status(401).json({ message: 'Invalid username or password'});
        }

        const isMatching = await bcrypt.compare(password, user.password);

        if(!isMatching){
            return res.status(401).json({ message: 'Invalid username or password'});
        }

        const accessToken = jwt.sign({
            user_id: user.user_id,
            email: user.email
        }, 
        env.ACCESS_TOKEN_SECRET,
        {
            expiresIn: "1h",
        });

        res.status(200).json({ 
            message: 'Login successful',
            accessToken: accessToken,
            user: {
                user_id: user.user_id,
                first_name: user.first_name,
                last_name: user.last_name,
                email: user.email,
            },
        });
    }
    catch(err){
        console.error('Login error: ', err);
        res.status(500).json({ message: 'Unable to process login'});
    }
});

// Register account
router.post('/register', authLimiter, async (req: Request<{}, {}, RegisterRequest>, res: Response) => {
    try{
        const { firstName, lastName, email, username, password } = req.body;

        if(!firstName){
            return res.status(400).json({ message: 'First name is required'} );
        }
        if(!lastName){
            return res.status(400).json({ message: 'Last name is required'} );
        }
        if(!email){
            return res.status(400).json({ message: 'Email is required'} );
        }
        if(!username){
            return res.status(400).json({ message: 'Username is required'} );
        }
        else if(username.length < 3){
            return res.status(400).json({ message: 'Username must be at least 3 characters' });
        }

        if(!password){
            return res.status(400).json({ message: 'Password is required'} );
        }
        else if(password.length < 8){
            return res.status(400).json({ message: 'Password must be at least 8 characters'} );
        }

        const salt = 10;
        const hashedPassword = await bcrypt.hash(password, salt);

        const profileQuery = `
        INSERT INTO users (first_name, last_name, email, username, password) 
        VALUES (?, ?, ?, ?, ?)
        `;
        const registerValues = [firstName, lastName, email, username, hashedPassword];

        const [registerData] = await db.query<ResultSetHeader>(profileQuery, registerValues);

        const walletQuery = `
        INSERT INTO wallets (user_id, balance) 
        VALUES (?, ?)
        `;

        const newUserId = registerData.insertId;
        const initialBalance = 0.00;

        const walletValues = [newUserId, initialBalance];

        const [walletData] = await db.query<ResultSetHeader>(walletQuery, walletValues);

        res.status(201).json({
            message: 'Registered successfully!',
            userId: newUserId,
            walletId: walletData.insertId
        });
    }
    catch(err){
        console.error('Registration error: ', err);
        res.status(500).json({ message: 'Unable to process user registration'});
    }
});

// forgot password
router.post('/forgot-password', authLimiter, async (req: Request<{}, {}, ForgotPasswordRequest>, res: Response) => {
    try{
        const email = req.body.email?.trim().toLowerCase();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if(!email){
            return res.status(400).json({ message: 'Email is required'});
        }
        else if(!emailRegex.test(email)){
            return res.status(400).json({ message: 'Please enter a valid email address'});
        }

        const emailQuery = `
        SELECT user_id, email 
        FROM users 
        WHERE email = ?
        `;

        const [forgotPasswordData] = await db.query<(ForgotPasswordRequest & RowDataPacket)[]>(emailQuery, [email]);

        const user =  forgotPasswordData[0];

        if(!user){
            return res.status(200).json({ message: 'If an account exists for that email, password reset instructions have been sent' });
        }

        const otp = crypto.randomInt(100000, 1000000).toString();
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

        const otpHash = await bcrypt.hash(otp, 10);
        console.log('OTP generated and hashed');

        const invalidateQuery = `
        UPDATE password_reset_otps
        SET used = TRUE
        WHERE user_id = ?
        AND used = FALSE
        `;

        await db.query(invalidateQuery, [user.user_id]);

        const otpQuery = `
        INSERT INTO password_reset_otps (user_id, otp_hash, expires_at)
        VALUES(?, ?, ?)
        `;

        await db.query(otpQuery, [user.user_id, otpHash, expiresAt]);
        console.log('OTP stored in database');

        await transporter.sendMail({
            from: env.EMAIL_USER,
            to: user.email,
            subject: 'Foodland Password Reset',
            text: `Your password reset verification code is ${otp}`
        })
        console.log('Email sent');

        res.status(200).json({ message: 'If an account exists for that email, password reset instructions have been sent' });
    }
    catch(err){
        console.error('Forgot password error: ', err);
        res.status(500).json({ message: 'Unable to process forgot password'})
    }
})

// verification code
router.post('/verify-otp', authLimiter, async (req: Request<{}, {}, VerifyOTPRequest>, res: Response) => {
    try{
        const email = req.body.email?.trim().toLowerCase();
        const otp = req.body.otp;

        if(!email || !otp){
            return res.status(400).json({ message: 'Email and verification code are required'})
        }

        const userQuery = `
        SELECT user_id
        FROM users
        WHERE email = ?`;

        const [userData] = await db.query<UserIdRow[]>(userQuery, [email]);

        const user = userData[0];

        if(!user){
            return res.status(401).json({ message: 'Invalid or expired verification code'});
        }

        const userId = user.user_id;

        const otpQuery = `
        SELECT otp_id, otp_hash, expires_at, used
        FROM password_reset_otps
        WHERE user_id = ? 
        AND used = false
        AND expires_at > NOW()
        ORDER BY otp_id DESC
        LIMIT 1 
        `;

        const [otpData] = await db.query<OTPRow[]>(otpQuery, [userId]);

        const otpRecord = otpData[0];

        if(!otpRecord){
            return res.status(401).json({ message: 'Invalid or expired verification code'});
        }

        const isValidOTP = await bcrypt.compare(otp, otpRecord.otp_hash);

        if(!isValidOTP){
            return res.status(401).json({ message: 'Invalid or expired verification code'});
        }

        const updateOTPQuery = `
        UPDATE password_reset_otps
        SET used = TRUE
        WHERE otp_id = ? AND used = FALSE
        `;

        const [updateResult] = await db.query<ResultSetHeader>(updateOTPQuery, [otpRecord.otp_id]);

        if(updateResult.affectedRows !== 1){
            return res.status(401).json({ message: 'Invalid or expired verification code'});
        }

        const resetToken = jwt.sign({
            user_id: userId,
            purpose: 'password-reset'
        },
        env.RESET_TOKEN_SECRET,
        {
            expiresIn: '10m'
        }
        );

        console.log('Token generated');

        return res.status(200).json({
            message: 'Email successfully verified',
            resetToken
        });
    }
    catch(err){
        console.error('Verification error: ', err);
        res.status(500).json({ message: 'Unable to process verification'});
    }
});

// reset password
router.post('/reset-password', authLimiter, verifyResetToken, async (req: Request<{}, {}, ResetPasswordRequest>, res: Response) => {
    try{
        const { newPassword, confirmNewPassword} = req.body;
        const userId = req.user.user_id;

        const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/;

        if(!newPassword || !confirmNewPassword){
            return res.status(400).json({ message: 'Password required'})
        }
        else if(newPassword.length < 10){
            return res.status(400).json({ message: 'Password must be at least 10 characters'})
        }
        else if(newPassword.length > 64){
            return res.status(400).json({ message: 'Password too long'})
        }
        else if(!passwordRegex.test(newPassword)){
            return res.status(400).json({ message: 'Password must include at least one letter, number, and a special character'})
        }
        else if(newPassword !== confirmNewPassword){
            return res.status(400).json({ message: 'Passwords do not match'})
        }

        const salt = 10;
        const hashedPassword = await bcrypt.hash(newPassword, salt);

        const updateQuery = `
        UPDATE users 
        SET password = ? 
        WHERE user_id = ?
        `;

        const [updateData] = await db.query<ResultSetHeader>(updateQuery, [hashedPassword, userId]);

        if(updateData.affectedRows === 0){
            return res.status(404).json({message: 'User not found'});
        }

        res.status(200).json({message: 'Password resetted successfully!'});
    }  
    catch(err){
        console.error('Reset password error: ', err);
        res.status(500).json({ message: 'Unable to process reset password'});
    }
})

// Protected route
router.get('/protected', apiLimiter, (req, res) => {
    res.json({
        message: 'You accessed a protected route!',
        user: req.user
    })
})

export default router;
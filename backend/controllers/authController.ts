import type { Request, Response } from 'express';
import type { User, LoginRequest, RegisterRequest, ForgotPasswordRequest, ResetPasswordRequest } from '../types/user.js';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import db from '../config/db.js';
import bcrypt from "bcrypt";
import crypto from 'crypto';
import transporter from '../utils/email.js';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import type { OTPRow, UserIdRow, VerifyOTPRequest, ForgotPasswordRow } from '../types/auth.js';

interface UserNameRow extends RowDataPacket{
    firstName: string,
    lastName: string
}

export const me = async (req: Request, res: Response): Promise<void> => {
    try{
        if(!req.user){
            res.status(401).json({ message: 'Unauthorized' });
            return;
        }

        const userId = req.user.user_id;

        const nameQuery = `
        SELECT first_name, last_name 
        FROM users 
        WHERE user_id = ?`;

        const [nameData] = await db.query<UserNameRow[]>(nameQuery, [userId]);

        const user = nameData[0];

        if(!user){
            res.status(404).json({ message: 'User not found'});
            return;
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
};

export const login = async (req: Request<{}, {}, LoginRequest>, res: Response): Promise<void> => {
    try{
        const username = req.body.username;
        const password = req.body.password;

        if(!username.trim() || typeof username !== 'string'){
            res.status(400).json({ message: 'Username is required'});
            return;
        }
        else if(!password.trim() || typeof password !== 'string'){
            res.status(400).json({ message: 'Password is required'});
            return;
        }

        const loginQuery = `
        SELECT user_id, username, password, first_name, last_name, email 
        FROM users 
        WHERE username = ?`;

        const [loginData] = await db.query<(User & RowDataPacket)[]>(loginQuery, [username]);

        const user = loginData[0];

        if(!user){
            res.status(401).json({ message: 'Invalid username or password'});
            return;
        }

        const isMatching = await bcrypt.compare(password, user.password);

        if(!isMatching){
            res.status(401).json({ message: 'Invalid username or password'});
            return;
        }

        const accessToken = jwt.sign({
            userId: user.user_id,
            email: user.email
        }, 
        env.ACCESS_TOKEN_SECRET,
        {
            expiresIn: "1h",
        });

        res.status(200).json({ 
            message: 'Login successful',
            accessToken,
            user: {
                userId: user.user_id,
                firstName: user.first_name,
                lastName: user.last_name,
                email: user.email,
            },
        });
    }
    catch(err){
        console.error('Login error: ', err);
        res.status(500).json({ message: 'Unable to process login'});
    }
}

export const register = async (req: Request<{}, {}, RegisterRequest>, res: Response): Promise<void> => {
    try{
        const { firstName, lastName, email, username, password } = req.body;

        if(!firstName || typeof firstName !== 'string'){
            res.status(400).json({ message: 'First name is required'} );
            return;
        }
        if(!lastName || typeof lastName !== 'string'){
            res.status(400).json({ message: 'Last name is required'} );
            return;
        }
        if(!email || typeof email !== 'string'){
            res.status(400).json({ message: 'Email is required'} );
            return;
        }
        if(!username || typeof username !== 'string'){
            res.status(400).json({ message: 'Username is required'} );
            return;
        }
        else if(username.length < 3){
            res.status(400).json({ message: 'Username must be at least 3 characters' });
            return;
        }

        if(!password || typeof password !== 'string'){
            res.status(400).json({ message: 'Password is required'} );
            return;
        }
        else if(password.length < 8){
            res.status(400).json({ message: 'Password must be at least 8 characters'} );
            return;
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
};

export const forgotPassword = async (req: Request<{}, {}, ForgotPasswordRequest>, res: Response): Promise<void> => {
    try{
        const email = req.body.email?.trim().toLowerCase();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if(!email || typeof email !== 'string'){
            res.status(400).json({ message: 'Email is required'});
            return;
        }
        else if(!emailRegex.test(email)){
            res.status(400).json({ message: 'Please enter a valid email address'});
            return;
        }

        const emailQuery = `
        SELECT user_id, email 
        FROM users 
        WHERE email = ?
        `;

        const [forgotPasswordData] = await db.query<ForgotPasswordRow[]>(emailQuery, [email]);

        const user =  forgotPasswordData[0];

        if(!user){
            res.status(200).json({ message: 'If an account exists for that email, password reset instructions have been sent' });
            return;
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
        res.status(500).json({ message: 'Unable to process forgot password'});
    }    
}

export const verifyOtp = async (req: Request<{}, {}, VerifyOTPRequest>, res: Response): Promise<void> => {
    try{
        const { email, otp } = req.body;

        if(
            !email || typeof email !== 'string' || !email.trim() || 
            !otp || typeof otp !== 'string' || !otp.trim()
        ){
            res.status(400).json({ message: 'Email and verification code are required'});
            return;
        }

        const normalizedEmail = email.trim().toLowerCase();

        const userQuery = `
        SELECT user_id
        FROM users
        WHERE email = ?`;

        const [userData] = await db.query<UserIdRow[]>(userQuery, [normalizedEmail]);

        const user = userData[0];

        if(!user){
            res.status(401).json({ message: 'Invalid or expired verification code'});
            return;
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
            res.status(401).json({ message: 'Invalid or expired verification code'});
            return
        }

        const isValidOTP = await bcrypt.compare(otp, otpRecord.otp_hash);

        if(!isValidOTP){
            res.status(401).json({ message: 'Invalid or expired verification code'});
            return;
        }

        const updateOTPQuery = `
        UPDATE password_reset_otps
        SET used = TRUE
        WHERE otp_id = ? AND used = FALSE
        `;

        const [updateResult] = await db.query<ResultSetHeader>(updateOTPQuery, [otpRecord.otp_id]);

        if(updateResult.affectedRows !== 1){
            res.status(401).json({ message: 'Invalid or expired verification code'});
            return;
        }

        const resetToken = jwt.sign({
            userId,
            purpose: 'password-reset'
        },
        env.RESET_TOKEN_SECRET,
        {
            expiresIn: '10m'
        }
        );

        console.log('Token generated');

        res.status(200).json({
            message: 'Email successfully verified',
            resetToken
        });
    }
    catch(err){
        console.error('Verification error: ', err);
        res.status(500).json({ message: 'Unable to process verification'});
    }    
}

export const resetPassword = async (req: Request<{}, {}, ResetPasswordRequest>, res: Response): Promise<void> => {
    try{
        const { newPassword, confirmNewPassword} = req.body;

        if(!req.user) {
            res.status(401).json({ message: 'Unauthorized' });
            return;
        }

        const userId = req.user.user_id;

        const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/;

        if(!newPassword || !confirmNewPassword){
            res.status(400).json({ message: 'Password required'});
            return;
        }
        else if(typeof newPassword !== 'string' || typeof confirmNewPassword !== 'string'){
            res.status(400).json({ message: 'Password required'});
        }

        else if(newPassword.length < 10){
            res.status(400).json({ message: 'Password must be at least 10 characters'});
            return;
        }
        else if(newPassword.length > 64){
            res.status(400).json({ message: 'Password too long'});
            return;
        }
        else if(!passwordRegex.test(newPassword)){
            res.status(400).json({ message: 'Password must include at least one letter, number, and a special character'});
            return;
        }
        else if(newPassword !== confirmNewPassword){
            res.status(400).json({ message: 'Passwords do not match'});
            return;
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
            res.status(404).json({message: 'User not found'});
            return;
        }

        res.status(200).json({message: 'Password resetted successfully!'});
    }  
    catch(err){
        console.error('Reset password error: ', err);
        res.status(500).json({ message: 'Unable to process reset password'});
    }    
}

export const protectedRoute = (req: Request, res: Response) => {
    res.json({
        message: 'You accessed a protected route!',
        user: req.user
    })
}
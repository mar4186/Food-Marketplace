import type { RowDataPacket } from "mysql2";

export interface ForgotPasswordRow extends RowDataPacket{
    userId: number,
    email: string
}

export interface VerifyOTPRequest{
    email: string;
    otp: string;
}

export interface UserIdRow extends RowDataPacket{
    user_id: number;
}

export interface OTPRow extends RowDataPacket{
    otp_id: number;
    otp_hash: string;
    expires_at: Date;
    used: boolean;
}
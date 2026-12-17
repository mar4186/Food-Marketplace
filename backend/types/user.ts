export interface UserRow{
    user_id: number;
    firstName: string;
    lastName: string;
    email: string;
    username: string;
    password: string;
}

export interface LoginRequest{
    username: string;
    password: string;
}

export interface RegisterRequest{
    firstName: string;
    lastName: string;
    email: string;
    username: string;
    password: string;
}

export interface ForgotPasswordRequest{
    email: string;
}

export interface ResetPasswordRequest{
    newPassword: string;
    confirmNewPassword: string;
}

export interface AuthenticatedUser{
    userId: number;
    email: string;
}

export interface ResetTokenUser{
    userId: number;
    purpose: 'password-reset';
}
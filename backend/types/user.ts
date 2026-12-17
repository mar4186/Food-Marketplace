export interface User{
    userId: number;
    firstName: string;
    lastName: string;
    email: string;
    username: string;
    password: string;
}

export interface ResetPasswordRequest{
    newPassword: string;
    confirmNewPassword: string;
}

export interface ResetTokenUser{
    userId: number;
    purpose: 'password-reset';
}

export type LoginRequest = Pick<User, 'username' | 'password'>;

export type RegisterRequest = Pick<User, 'firstName' | 'lastName' | 'email' | 'username' | 'password'>;

export type ForgotPasswordRequest = Pick<User, 'email'>;

export type AuthenticatedUser = Pick<User, 'userId' | 'email'>;

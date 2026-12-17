import dotenv from 'dotenv';

dotenv.config();

const requiredEnv = (key: string): string => {
    const value = process.env[key];

    if(!value){
        throw new Error(`Missing environment variable: ${key}`);
    }

    return value;
}

export const env = {
    DB_HOST: requiredEnv('DB_HOST'),
    DB_PORT: Number(process.env.DB_PORT) || 3306,
    DB_USER: requiredEnv('DB_USER'),
    DB_PASSWORD: requiredEnv('DB_PASSWORD'),
    DB_NAME: requiredEnv('DB_NAME'),
    FRONTEND_URL: requiredEnv('FRONTEND_URL'),
    EMAIL_USER: requiredEnv('EMAIL_USER'),
    EMAIL_PASS: requiredEnv('EMAIL_PASS'),
    ACCESS_TOKEN_SECRET: requiredEnv('ACCESS_TOKEN_SECRET'),
    RESET_TOKEN_SECRET: requiredEnv('RESET_TOKEN_SECRET')
};
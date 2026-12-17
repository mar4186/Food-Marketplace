import mysql from 'mysql2';
import { env } from './env.js';

const db = mysql.createPool({
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
}).promise();

const testConnection = async () => {
    try{
        const connection = await db.getConnection();

        console.log('Connected to database');

        connection.release();
    }
    catch(err){
        console.error('Database connection failed', err);
    }
};

testConnection();

export default db;
import cors from 'cors'
import express from 'express';
import dotenv from 'dotenv';

dotenv.config();
const app = express();

app.use(express.json());
app.use(cors({origin: process.env.FRONTEND_URL}));

import authRoute from './routes/authRoutes.js';
import productRoute from './routes/productRoutes.js';
import walletRoute from './routes/walletRoutes.js';

app.use('/api/auth', authRoute);
app.use('/api/products', productRoute);
app.use('/api/wallet', walletRoute);

// Server

const PORT = 8181;

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Listening on port ${PORT}...`);
})
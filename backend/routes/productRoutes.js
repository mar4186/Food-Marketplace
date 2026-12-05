import express from 'express';
import db from '../config/db.js';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import { apiLimiter } from '../middleware/rateLimiter.js';
import { verifyToken } from '../middleware/authMiddleware.js';

dotenv.config();
const router = express.Router();

// get all products
router.get('/products', apiLimiter, verifyToken, async (req, res) => {
    try{
        const [products] = await db.query('SELECT * FROM products');

        console.log('Products retrieved');
        res.status(200).json(products);
    }
    catch(err){
        console.log('Database error: ', err);
        res.status(500).json({ message: 'Unable to retrieve products'});
    }
});

// get one product
router.get('/products/:id', apiLimiter, verifyToken, async (req, res) => {
    try{
        const productId = req.params.id;

        const productQuery = 'SELECT * FROM products WHERE product_id = ?';
        const [products] = await db.query(productQuery, [productId]);

        console.log('Product retrieved');
        res.status(200).json(products);
    }
    catch(err){
        console.error('Database error: ', err);
        res.status(500).json({ message: 'Unable to retrieve product'});
    }
})

export default router;
import express from 'express';
import db from '../config/db.js';
import type { RowDataPacket } from 'mysql2';
import type { Product } from '../types/product.js';
import { apiLimiter } from '../middleware/rateLimiter.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();

// get all products
router.get('/products', apiLimiter, verifyToken, async (req, res) => {
    try{
        const [products] = await db.query<(Product & RowDataPacket)[]>('SELECT * FROM products');

        if(products.length === 0){
            return res.status(404).json({ message: 'Product not found'});
        }

        console.log('Products retrieved');
        res.status(200).json(products);
    }
    catch(err){
        console.error('Database error: ', err);
        res.status(500).json({ message: 'Unable to retrieve products'});
    }
});

// get one product
router.get('/products/:id', apiLimiter, verifyToken, async (req, res) => {
    try{
        const productId = Number(req.params.id);

        if(!Number.isInteger(productId) || productId <= 0){
            return res.status(400).json({ message: 'Invalid product ID'});
        }

        const productQuery = `
        SELECT * 
        FROM products 
        WHERE product_id = ?
        `;

        const [products] = await db.query<(Product & RowDataPacket)[]>(productQuery, [productId]);

        const product = products[0];

        if(!product){
            return res.status(404).json({ message: 'Product not found'});
        }

        console.log('Product retrieved');
        res.status(200).json(product);
    }
    catch(err){
        console.error('Database error: ', err);
        res.status(500).json({ message: 'Unable to retrieve product'});
    }
})

export default router;
import express from 'express';
import { apiLimiter } from '../middleware/rateLimiter.js';
import { verifyToken } from '../middleware/authMiddleware.js';
import { getProductById, getProducts } from '../controllers/productController.js';

const router = express.Router();

// get all products
router.get('/products', apiLimiter, verifyToken, getProducts);

// get one product
router.get('/products/:id', apiLimiter, verifyToken, getProductById);

export default router;
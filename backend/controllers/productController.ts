import type {Request, Response} from 'express';
import db from '../config/db.js';
import type { RowDataPacket } from 'mysql2';
import type { Product } from '../types/product.js';

export const getProducts = async (req: Request, res: Response): Promise<void> => {
    try{
        const [products] = await db.query<(Product & RowDataPacket)[]>('SELECT * FROM products');

        console.log('Products retrieved');
        res.status(200).json(products);
    }
    catch(err){
        console.error('Database error: ', err);
        res.status(500).json({ message: 'Unable to retrieve products'});
    }    
}

export const getProductById = async (req: Request, res: Response): Promise<void> => {
    try{
        const productId = Number(req.params.id);

        if(!Number.isInteger(productId) || productId <= 0){
            res.status(400).json({ message: 'Invalid product ID'});
            return;
        }

        const productQuery = `
        SELECT * 
        FROM products 
        WHERE product_id = ?
        `;

        const [products] = await db.query<(Product & RowDataPacket)[]>(productQuery, [productId]);

        const product = products[0];

        if(!product){
            res.status(404).json({ message: 'Product not found'});
            return;
        }

        console.log('Product retrieved');
        res.status(200).json(product);
    }
    catch(err){
        console.error('Database error: ', err);
        res.status(500).json({ message: 'Unable to retrieve product'});
    }    
}
export interface Product{
    product_id: number,
    product_name: string,
    category_id: number,
    quantity: number,
    price: number,
    description: string | null,
    image_url: string | null
}
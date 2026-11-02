// Ecommerce cart example — cart state in React context (read-heavy, write-rare),
// optimistic cart update with rollback, and the single source of truth pattern.
import { z } from 'zod';

export const productSchema = z.object({
    id: z.string().min(1),
    name: z.string().min(1),
    price: z.number().nonnegative(),
});

export const cartItemSchema = z.object({
    productId: z.string().min(1),
    qty: z.number().int().positive(),
});

export const cartResponseSchema = z.object({
    items: z.array(cartItemSchema),
    total: z.number().nonnegative(),
});

export type Product = z.infer<typeof productSchema>;
export type CartItem = z.infer<typeof cartItemSchema>;
export type Cart = z.infer<typeof cartResponseSchema>;

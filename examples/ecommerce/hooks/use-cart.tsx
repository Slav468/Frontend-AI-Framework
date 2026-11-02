// Cart context: read-heavy, write-rare. The cart query lives here so every
// consumer reads one source of truth (skills/react/create-context).
import { createContext, useContext, type ReactNode } from 'react';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { CartServiceError, cartService, CART_KEY } from '../api/cart-service';
import type { Cart } from '../schema';

type CartContextValue = {
    cart: UseQueryResult<Cart, CartServiceError>;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
    const cart = useQuery<Cart, CartServiceError>({
        queryKey: [CART_KEY],
        queryFn: ({ signal }) => cartService.get(signal),
        staleTime: 15_000,
    });
    return <CartContext.Provider value={{ cart }}>{children}</CartContext.Provider>;
}

export function useCart() {
    const ctx = useContext(CartContext);
    if (!ctx) throw new Error('useCart must be used inside CartProvider');
    return ctx.cart;
}

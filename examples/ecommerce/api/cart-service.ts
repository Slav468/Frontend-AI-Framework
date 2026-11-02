// Cart service: transport + typed errors, single request core.
import { cartResponseSchema } from '../schema';

const BASE = '/api/cart';

export type CartError =
    | { kind: 'transport'; retryable: boolean }
    | { kind: 'validation'; fieldErrors: Record<string, string[]> }
    | { kind: 'notFound' };

export class CartServiceError extends Error {
    constructor(public readonly payload: CartError) {
        super(`cart service: ${payload.kind}`);
    }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);
    const signal = init?.signal ?? controller.signal;
    const external = init?.signal;
    const onAbort = () => controller.abort();
    external?.addEventListener('abort', onAbort);

    try {
        const response = await fetch(`${BASE}${path}`, {
            ...init,
            signal,
            headers: { 'Content-Type': 'application/json', ...init?.headers },
        });
        if (!response.ok) {
            if (response.status === 404) throw new CartServiceError({ kind: 'notFound' });
            if (response.status === 422) {
                const body = (await response.json().catch(() => ({}))) as {
                    errors?: Record<string, string[]>;
                };
                throw new CartServiceError({ kind: 'validation', fieldErrors: body.errors ?? {} });
            }
            throw new CartServiceError({ kind: 'transport', retryable: response.status >= 500 });
        }
        return response.json() as Promise<T>;
    } catch (e) {
        if (e instanceof CartServiceError) throw e;
        throw new CartServiceError({ kind: 'transport', retryable: true });
    } finally {
        clearTimeout(timer);
        external?.removeEventListener('abort', onAbort);
    }
}

export const cartService = {
    get(signal?: AbortSignal) {
        return request<unknown>('', { signal }).then((raw) => cartResponseSchema.parse(raw));
    },
    // A mutation-like add: service owns the request; the hook owns optimism.
    async add(productId: string, qty: number, signal?: AbortSignal) {
        return request<unknown>('', {
            method: 'POST',
            body: JSON.stringify({ productId, qty }),
            signal,
        }).then((raw) => cartResponseSchema.parse(raw));
    },
};

export const CART_KEY = 'cart';

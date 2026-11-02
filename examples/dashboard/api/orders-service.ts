// Dashboard service: transport + typed errors. Components never call fetch()
// directly (skills/api/create-api-service).
import { ordersResponse, type OrderRow } from '../schema';

const BASE = '/api/orders';
const TIMEOUT_MS = 10_000;

export type OrdersError =
    | { kind: 'transport'; retryable: boolean }
    | { kind: 'validation'; fieldErrors: Record<string, string[]> }
    | { kind: 'notFound' }
    | { kind: 'forbidden' };

export class OrdersServiceError extends Error {
    constructor(public readonly payload: OrdersError) {
        super(`orders service: ${payload.kind}`);
    }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    const signal = init?.signal ?? controller.signal;
    // Combine external abort with the timeout abort (AbortSignal.any is modern;
    // manual wiring keeps the example dependency-light).
    const external = init?.signal;
    const onAbort = () => controller.abort();
    external?.addEventListener('abort', onAbort);

    try {
        const response = await fetch(`${BASE}${path}`, { ...init, signal });
        if (!response.ok) {
            if (response.status === 404) throw new OrdersServiceError({ kind: 'notFound' });
            if (response.status === 403) throw new OrdersServiceError({ kind: 'forbidden' });
            if (response.status === 422) {
                const body = (await response.json().catch(() => ({}))) as {
                    errors?: Record<string, string[]>;
                };
                throw new OrdersServiceError({
                    kind: 'validation',
                    fieldErrors: body.errors ?? {},
                });
            }
            throw new OrdersServiceError({ kind: 'transport', retryable: response.status >= 500 });
        }
        return response.json() as Promise<T>;
    } catch (e) {
        if (e instanceof OrdersServiceError) throw e;
        throw new OrdersServiceError({ kind: 'transport', retryable: true });
    } finally {
        clearTimeout(timer);
        external?.removeEventListener('abort', onAbort);
    }
}

export const ordersService = {
    list(signal?: AbortSignal) {
        return request<unknown>('', { signal }).then((raw) => ordersResponse.parse(raw));
    },
};

export const ORDER_FETCH_KEY = 'orders';
export type { OrderRow };

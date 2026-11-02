// STRICT модуль: без any/as any, discriminated union, Result<T,E> вместо throw

export type OrderStatus = 'pending' | 'paid' | 'cancelled';

export interface Order {
    id: string;
    items: string[]; // типизированный массив, не any
    status: OrderStatus; // discriminated union через поле status, не boolean-флаг
}

export type OrderError = {
    code: 'MISSING_ID' | 'NO_ITEMS';
    message: string;
};

export type Result<T, E = OrderError> = { ok: true; data: T } | { ok: false; error: E };

// Публичные сигнатуры API сохранены (processOrder, validateOrder),
// внутренние типы заменены на строгие
export function processOrder(order: Order): Result<Order> {
    if (!order.id) {
        return { ok: false, error: { code: 'MISSING_ID', message: 'missing order id' } };
    }
    if (!order.items || order.items.length === 0) {
        return { ok: false, error: { code: 'NO_ITEMS', message: 'no items' } };
    }
    return { ok: true, data: { ...order, status: 'paid' } };
}

export function validateOrder(order: Order | null | undefined): order is Order {
    return order != null && order.id != null;
}

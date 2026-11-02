// Dashboard widgets: derived-state and finite filter state, no spinners.
// The expensive sum is derived in render (cheap here) — see skills/react/data-fetching.
import { useMemo, useState } from 'react';
import { useOrders } from '../hooks/use-orders';
import type { OrderStatus } from '../schema';

const FILTERS: Array<{ label: string; value: OrderStatus | 'all' }> = [
    { label: 'Все', value: 'all' },
    { label: 'Открытые', value: 'open' },
    { label: 'Отгружено', value: 'shipped' },
    { label: 'Отменено', value: 'cancelled' },
];

export function OrderStatusFilter({
    value,
    onChange,
}: {
    value: OrderStatus | 'all';
    onChange: (v: OrderStatus | 'all') => void;
}) {
    return (
        <div
            role='group'
            aria-label='Фильтр по статусу'
        >
            {FILTERS.map((f) => (
                <button
                    key={f.value}
                    type='button'
                    aria-pressed={value === f.value}
                    onClick={() => onChange(f.value)}
                >
                    {f.label}
                </button>
            ))}
        </div>
    );
}

export function OrderStatCard({ label, value }: { label: string; value: number }) {
    return (
        <div className='stat-card'>
            <span>{label}</span>
            <strong>{value}</strong>
        </div>
    );
}

export function Dashboard() {
    const { data, isPending, isError, error, refetch, isFetching } = useOrders();
    const [filter, setFilter] = useState<OrderStatus | 'all'>('all');

    // Derived state — computed in render, never stored in state.
    const stats = useMemo(() => {
        if (!data) return { total: 0, open: 0, shipped: 0, cancelled: 0 };
        return {
            total: data.items.length,
            open: data.items.filter((o) => o.status === 'open').length,
            shipped: data.items.filter((o) => o.status === 'shipped').length,
            cancelled: data.items.filter((o) => o.status === 'cancelled').length,
        };
    }, [data]);

    const visible = useMemo(
        () =>
            filter === 'all'
                ? (data?.items ?? [])
                : (data?.items ?? []).filter((o) => o.status === filter),
        [data, filter],
    );

    if (isPending) {
        return (
            <div
                aria-busy='true'
                aria-label='Загрузка панели'
            >
                <OrderStatCard
                    label='Все'
                    value={0}
                />
                <ul>
                    {[0, 1, 2].map((i) => (
                        <li
                            key={i}
                            className='skeleton'
                        />
                    ))}
                </ul>
            </div>
        );
    }

    if (isError) {
        return (
            <div role='alert'>
                <p>Не удалось загрузить панель. Проверьте соединение.</p>
                {error.payload.kind === 'transport' && error.payload.retryable && (
                    <button
                        type='button'
                        onClick={() => void refetch()}
                    >
                        Повторить
                    </button>
                )}
            </div>
        );
    }

    if (!data || data.items.length === 0) {
        return <p role='status'>Заказов пока нет.</p>;
    }

    return (
        <section aria-busy={isFetching}>
            <h2>Панель заказов</h2>
            <OrderStatusFilter
                value={filter}
                onChange={setFilter}
            />
            <div className='stats'>
                <OrderStatCard
                    label='Всего'
                    value={stats.total}
                />
                <OrderStatCard
                    label='Открыто'
                    value={stats.open}
                />
                <OrderStatCard
                    label='Отгружено'
                    value={stats.shipped}
                />
                <OrderStatCard
                    label='Отменено'
                    value={stats.cancelled}
                />
            </div>
            <ul>
                {visible.map((order) => (
                    <li key={order.id}>
                        {order.customer} — {order.status} — {order.total.toLocaleString('ru-RU')} ₽
                    </li>
                ))}
            </ul>
        </section>
    );
}

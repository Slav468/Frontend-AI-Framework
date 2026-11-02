// Product catalog UI: loading/empty/error-product states, and an optimistic
// add-to-cart via the context query client.
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCart } from '../hooks/use-cart';
import { cartService, CART_KEY } from '../api/cart-service';
import { productSchema, type Product } from '../schema';

export function ProductCatalog() {
    const qc = useQueryClient();
    const cart = useCart();

    const { data, isPending, isError, error } = useQuery({
        queryKey: ['products'],
        queryFn: async ({ signal }) => {
            const res = await fetch('/api/products', { signal });
            if (!res.ok) throw new Error(`products: ${res.status}`);
            return productSchema.array().parse(await res.json());
        },
    });

    function optimisticAdd(product: Product) {
        // Optimistic: update the cart locally, reconcile on the response, roll back on error.
        const prev = qc.getQueryData([CART_KEY]);
        const current = cart.data?.items ?? [];
        const existing = current.find((i) => i.productId === product.id);
        const nextItems = existing
            ? current.map((i) => (i.productId === product.id ? { ...i, qty: i.qty + 1 } : i))
            : [...current, { productId: product.id, qty: 1 }];
        qc.setQueryData([CART_KEY], {
            items: nextItems,
            total: (cart.data?.total ?? 0) + product.price,
        });
        void cartService
            .add(product.id, 1)
            .then((fresh) => qc.setQueryData([CART_KEY], fresh))
            .catch(() => qc.setQueryData([CART_KEY], prev));
    }

    if (isPending) {
        return (
            <div
                aria-busy='true'
                aria-label='Загрузка товаров'
            >
                <p>Загрузка товаров…</p>
            </div>
        );
    }

    if (isError) {
        return (
            <div role='alert'>
                <p>Не удалось загрузить товары. {String(error)}</p>
            </div>
        );
    }

    if (!data || data.length === 0) {
        return <p role='status'>Товаров пока нет.</p>;
    }

    return (
        <ul>
            {data.map((p) => (
                <li key={p.id}>
                    <span>
                        {p.name} — {p.price.toLocaleString('ru-RU')} ₽
                    </span>
                    <button
                        type='button'
                        onClick={() => optimisticAdd(p)}
                    >
                        В корзину
                    </button>
                </li>
            ))}
        </ul>
    );
}

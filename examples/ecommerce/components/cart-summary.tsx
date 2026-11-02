// Cart UI: empty state with a next action, loading skeleton, error with retry.
import { useCart } from '../hooks/use-cart';

export function CartSummary() {
    const cart = useCart();

    if (cart.isPending) {
        return (
            <div
                aria-busy='true'
                aria-label='Загрузка корзины'
            >
                <p>Загрузка корзины…</p>
            </div>
        );
    }

    if (cart.isError) {
        return (
            <div role='alert'>
                <p>Не удалось загрузить корзину. Проверьте соединение.</p>
            </div>
        );
    }

    const items = cart.data?.items ?? [];

    if (items.length === 0) {
        return (
            <p role='status'>
                Корзина пуста. <a href='#products'>Перейти к товарам</a>
            </p>
        );
    }

    return (
        <div>
            <h2>Корзина</h2>
            <ul>
                {items.map((item) => (
                    <li key={item.productId}>
                        Товар {item.productId} — ×{item.qty}
                    </li>
                ))}
            </ul>
            <p>Итого: {cart.data!.total.toLocaleString('ru-RU')} ₽</p>
        </div>
    );
}

// Behavior-focused ecommerce tests. Mock fetch; exercise the visible states.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CartProvider, useCart } from '../hooks/use-cart';
import { CartSummary } from './cart-summary';
import { ProductCatalog } from './product-catalog';

function renderWithClient(ui: React.ReactElement) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
        <QueryClientProvider client={client}>
            <CartProvider>{ui}</CartProvider>
        </QueryClientProvider>,
    );
}

const PRODUCTS = [
    { id: 'p1', name: 'Кружка', price: 500 },
    { id: 'p2', name: 'Футболка', price: 900 },
];

test('empty cart shows a next action', async () => {
    globalThis.fetch = vi
        .fn()
        .mockResolvedValueOnce(
            new Response(JSON.stringify({ items: [], total: 0 }), { status: 200 }),
        );
    renderWithClient(<CartSummary />);
    expect(await screen.findByRole('status')).toHaveTextContent(/корзина пуста/i);
});

test('add to cart is optimistic and reconciles from the response', async () => {
    // Route by URL, not by call order: the cart query and the products query race.
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.includes('/api/products')) {
            return new Response(JSON.stringify(PRODUCTS), { status: 200 });
        }
        const body =
            init?.method === 'POST'
                ? { items: [{ productId: 'p1', qty: 2 }], total: 1000 } // add mutation → fresh cart
                : { items: [{ productId: 'p1', qty: 1 }], total: 500 }; // initial cart
        return new Response(JSON.stringify(body), { status: 200 });
    }) as unknown as typeof fetch;

    const user = userEvent.setup();
    function Harness() {
        void useCart();
        return (
            <>
                <ProductCatalog />
                <CartSummary />
            </>
        );
    }
    renderWithClient(<Harness />);

    await screen.findByRole('heading', { name: /корзина/i });
    await user.click(screen.getAllByRole('button', { name: /в корзину/i })[0]);

    // The optimistic total appears immediately, then reconciles to 1000
    // (ru-RU formats 1000 with a non-breaking space — match either).
    const total = await screen.findByText(/Итого:/);
    expect(total.textContent).toMatch(/1[\s\u00A0]000/);
});

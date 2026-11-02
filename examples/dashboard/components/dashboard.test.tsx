// Behavior-focused dashboard tests. Mock the fetch used by the service;
// exercise the states a user can see.
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Dashboard } from './dashboard';

function renderWithClient(ui: React.ReactElement) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

const ORDERS = {
    items: [
        {
            id: 'o1',
            customer: 'Анна',
            status: 'open',
            total: 120,
            placedAt: new Date().toISOString(),
        },
        {
            id: 'o2',
            customer: 'Борис',
            status: 'shipped',
            total: 340,
            placedAt: new Date().toISOString(),
        },
        {
            id: 'o3',
            customer: 'Вера',
            status: 'cancelled',
            total: 60,
            placedAt: new Date().toISOString(),
        },
    ],
};

test('shows the four metric cards and the order rows', async () => {
    globalThis.fetch = vi
        .fn()
        .mockResolvedValue(new Response(JSON.stringify(ORDERS), { status: 200 }));
    renderWithClient(<Dashboard />);

    expect(await screen.findByRole('heading', { name: /панель заказов/i })).toBeInTheDocument();
    // Scope to each stat card: several cards can share the same number (open=1, shipped=1).
    expect(within(screen.getByText('Всего').parentElement!).getByText('3')).toBeInTheDocument();
    expect(within(screen.getByText('Открыто').parentElement!).getByText('1')).toBeInTheDocument();
    expect(screen.getByText(/анна/i)).toBeInTheDocument();
    expect(screen.getByText(/борис/i)).toBeInTheDocument();
});

test('filters the table by status (derived state, no extra fetch)', async () => {
    globalThis.fetch = vi
        .fn()
        .mockResolvedValue(new Response(JSON.stringify(ORDERS), { status: 200 }));
    const user = userEvent.setup();
    renderWithClient(<Dashboard />);

    await screen.findByRole('heading', { name: /панель заказов/i });
    await user.click(screen.getByRole('button', { name: /открытые/i }));
    expect(screen.getByText(/анна/i)).toBeInTheDocument();
    expect(screen.queryByText(/борис/i)).not.toBeInTheDocument();
    // fetch was called once — filtering is client-side.
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
});

test('renders a retryable error state on transport failure', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(new Response('boom', { status: 500 }));
    renderWithClient(<Dashboard />);
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /повторить/i })).toBeInTheDocument();
});

test('shows the empty state when there are no orders', async () => {
    globalThis.fetch = vi
        .fn()
        .mockResolvedValue(new Response(JSON.stringify({ items: [] }), { status: 200 }));
    renderWithClient(<Dashboard />);
    expect(await screen.findByText(/заказов пока нет/i)).toBeInTheDocument();
});

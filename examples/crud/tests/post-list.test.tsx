// Behavior-focused tests: they survive internal refactors (personas/test-engineer).
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PostList } from '../components/post-list';

function renderWithClient(ui: React.ReactElement) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

test('renders the empty state with a next action', async () => {
    globalThis.fetch = vi
        .fn()
        .mockResolvedValue(
            new Response(JSON.stringify({ items: [], nextCursor: null }), { status: 200 }),
        );
    renderWithClient(<PostList onSelect={() => {}} />);
    expect(await screen.findByText(/записей пока нет/i)).toBeInTheDocument();
});

test('renders a retryable error state on transport failure', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(new Response('boom', { status: 500 }));
    renderWithClient(<PostList onSelect={() => {}} />);
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /повторить/i })).toBeInTheDocument();
});

test('renders posts with stable keys and opens detail on click', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
        new Response(
            JSON.stringify({
                items: [
                    {
                        id: 'p1',
                        title: 'First',
                        body: 'b',
                        status: 'draft',
                        authorId: 'a1',
                        createdAt: new Date().toISOString(),
                    },
                ],
                nextCursor: null,
            }),
            { status: 200 },
        ),
    );
    const onSelect = vi.fn();
    renderWithClient(<PostList onSelect={onSelect} />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: /first/i }));
    expect(onSelect).toHaveBeenCalledWith('p1');
});

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PostForm } from '../components/post-form';
import { PostList } from '../components/post-list';

function renderWithClient(ui: React.ReactNode) {
    const client = new QueryClient({
        defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

function post(id: string, title: string) {
    return {
        id,
        title,
        body: 'Body',
        status: 'draft',
        authorId: 'a1',
        createdAt: new Date().toISOString(),
    };
}

describe('CRUD executable scenarios', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    test('CRUD-01: loads the list, creates a post, invalidates the list, and shows the new item', async () => {
        let items = [post('p1', 'Existing post')];
        globalThis.fetch = vi
            .fn()
            .mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
                const url = String(input);
                if (url.endsWith('/api/posts') && (!init?.method || init.method === 'GET')) {
                    return new Response(JSON.stringify({ items, nextCursor: null }), {
                        status: 200,
                    });
                }
                if (url.endsWith('/api/posts') && init?.method === 'POST') {
                    const body = JSON.parse(String(init.body)) as {
                        title: string;
                        body: string;
                        status: string;
                        authorId: string;
                    };
                    const created = post('p2', body.title);
                    items = [...items, created];
                    return new Response(JSON.stringify(created), { status: 200 });
                }
                return new Response('not found', { status: 404 });
            });

        const user = userEvent.setup();
        const onCreated = vi.fn();
        renderWithClient(
            <>
                <PostList onSelect={() => {}} />
                <PostForm onCreated={onCreated} />
            </>,
        );

        expect(await screen.findByRole('button', { name: /existing post/i })).toBeInTheDocument();
        await user.type(screen.getByLabelText(/заголовок/i), 'Created from scenario');
        await user.type(screen.getByLabelText(/текст/i), 'Body');
        await user.type(screen.getByLabelText(/автор/i), 'a1');
        await user.click(screen.getByRole('button', { name: /сохранить/i }));

        await waitFor(() => expect(onCreated).toHaveBeenCalledTimes(1));
        expect(
            await screen.findByRole('button', { name: /created from scenario/i }),
        ).toBeInTheDocument();
    });

    test('CRUD-02: blocks an invalid form submission before the mutation boundary', async () => {
        const fetchMock = vi.fn();
        globalThis.fetch = fetchMock;
        const user = userEvent.setup();
        const onCreated = vi.fn();
        renderWithClient(<PostForm onCreated={onCreated} />);

        await user.type(screen.getByLabelText(/заголовок/i), 'Valid title');
        await user.type(screen.getByLabelText(/автор/i), 'a1');
        // `body` is required, so the browser constraint prevents the React form action.
        await user.click(screen.getByRole('button', { name: /сохранить/i }));

        expect(fetchMock).not.toHaveBeenCalled();
        expect(onCreated).not.toHaveBeenCalled();
    });
});

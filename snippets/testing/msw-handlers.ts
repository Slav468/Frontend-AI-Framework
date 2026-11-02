// MSW (Mock Service Worker) session setup at the HTTP boundary.
// Keeps component/integration tests fast and refactor-safe: mock fetch/XHR by
// URL regardless of the data library used. See skills/testing/mock-boundaries.
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

const HANDLERS = [
    http.get('/api/user/:id', ({ params }) =>
        HttpResponse.json({ id: params.id, name: 'Ada', email: 'ada@example.com' }),
    ),
    http.post('/api/user', async ({ request }) => {
        const body = (await request.json()) as { name?: string };
        if (!body.name) {
            return HttpResponse.json({ message: 'name is required' }, { status: 400 });
        }
        return HttpResponse.json({ id: 'u_1', ...body }, { status: 201 });
    }),
];

export const server = setupServer(...HANDLERS);

// Wire into your test setup file:
//   beforeAll(() => server.listen())
//   afterEach(() => server.resetHandlers())
//   afterAll(() => server.close())

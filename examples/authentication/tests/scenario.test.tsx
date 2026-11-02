import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LoginForm } from '../components/login-form';
import { SessionGuard } from '../components/session-guard';
import { authService } from '../api/auth-service';
import * as useAuth from '../hooks/use-auth';
import { AuthServiceError } from '../schema';

vi.mock('../hooks/use-auth');
const mockedUseAuth = vi.mocked(useAuth);

function renderWithClient(ui: React.ReactNode) {
    const client = new QueryClient({
        defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe('Authentication executable scenarios', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    test('AUTH-01: successful login transitions the user into the authenticated flow', async () => {
        const login = vi
            .fn()
            .mockResolvedValue({ userId: 'u1', email: 'user@example.com', role: 'user' });
        mockedUseAuth.useLogin.mockReturnValue({ mutateAsync: login } as any);

        const onLogin = vi.fn();
        const user = userEvent.setup();
        renderWithClient(<LoginForm onLogin={onLogin} />);

        await user.type(screen.getByLabelText(/email/i), 'user@example.com');
        await user.type(screen.getByLabelText(/пароль/i), 'password123');
        await user.click(screen.getByRole('button', { name: /войти/i }));

        await waitFor(() =>
            expect(login).toHaveBeenCalledWith({
                email: 'user@example.com',
                password: 'password123',
            }),
        );
        expect(onLogin).toHaveBeenCalledTimes(1);
    });

    test('AUTH-02: concurrent 401 responses share one refresh and retry once', async () => {
        let meCalls = 0;
        let refreshCalls = 0;
        globalThis.fetch = vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
            const url = String(input);
            if (url.endsWith('/api/auth/me')) {
                meCalls += 1;
                if (meCalls <= 2) return new Response('', { status: 401 });
                return new Response(
                    JSON.stringify({ userId: 'u1', email: 'user@example.com', role: 'user' }),
                    { status: 200 },
                );
            }
            if (url.endsWith('/api/auth/refresh')) {
                refreshCalls += 1;
                await new Promise((resolve) => setTimeout(resolve, 5));
                // 204 is a null-body status: `new Response('', { status: 204 })` throws.
                return new Response(null, { status: 204 });
            }
            return new Response('', { status: 404 });
        });

        const [first, second] = await Promise.all([
            authService.getSession(),
            authService.getSession(),
        ]);
        expect(first?.userId).toBe('u1');
        expect(second?.userId).toBe('u1');
        expect(refreshCalls).toBe(1);
        expect(meCalls).toBe(4);
    });

    test('AUTH-03: forbidden state does not become an unauthenticated redirect', () => {
        mockedUseAuth.useSession.mockReturnValue({
            data: null,
            isPending: false,
            isError: true,
            error: new AuthServiceError({ kind: 'forbidden' }),
        } as any);
        const onUnauthenticated = vi.fn();

        renderWithClient(
            <SessionGuard onUnauthenticated={onUnauthenticated}>
                <p>protected content</p>
            </SessionGuard>,
        );

        expect(onUnauthenticated).not.toHaveBeenCalled();
    });
});

// Behavior-focused tests: survive internal refactors (personas/test-engineer).
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LoginForm } from '../components/login-form';
import { SessionGuard } from '../components/session-guard';
import { AuthServiceError } from '../schema';
import * as useAuth from '../hooks/use-auth';

// Mock the hooks module so we control session/login state without network.
vi.mock('../hooks/use-auth');
const mockedUseAuth = vi.mocked(useAuth);

function renderWithClient(ui: React.ReactElement) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe('LoginForm', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    test('renders field errors returned by the server', async () => {
        mockedUseAuth.useLogin.mockReturnValue({
            mutateAsync: vi
                .fn()
                .mockRejectedValue(
                    new AuthServiceError({
                        kind: 'validation',
                        fieldErrors: { email: ['Введите email'] },
                    }),
                ),
        } as any);

        const user = userEvent.setup();
        renderWithClient(<LoginForm onLogin={() => {}} />);
        // Valid per the shared zod schema (TLD >= 2 chars) so the request reaches the mocked service layer.
        await user.type(screen.getByLabelText(/email/i), 'user@example.com');
        await user.type(screen.getByLabelText(/пароль/i), 'password123');
        await user.click(screen.getByRole('button', { name: /войти/i }));
        expect(await screen.findByText(/введите email/i)).toBeInTheDocument();
    });

    test('fires onLogin on success', async () => {
        mockedUseAuth.useLogin.mockReturnValue({
            mutateAsync: vi
                .fn()
                .mockResolvedValue({ userId: 'u1', email: 'user@example.com', role: 'user' }),
        } as any);

        const onLogin = vi.fn();
        const user = userEvent.setup();
        renderWithClient(<LoginForm onLogin={onLogin} />);
        await user.type(screen.getByLabelText(/email/i), 'user@example.com');
        await user.type(screen.getByLabelText(/пароль/i), 'password123');
        await user.click(screen.getByRole('button', { name: /войти/i }));
        // The form action is async — the callback fires after the action settles.
        await waitFor(() => expect(onLogin).toHaveBeenCalled());
    });
});

describe('SessionGuard', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    test('renders children when a session exists', () => {
        mockedUseAuth.useSession.mockReturnValue({
            data: { userId: 'u1', email: 'a@b.c', role: 'user' },
            isPending: false,
            isError: false,
        } as any);
        const onUnauthenticated = vi.fn();

        renderWithClient(
            <SessionGuard onUnauthenticated={onUnauthenticated}>
                <p>protected content</p>
            </SessionGuard>,
        );
        expect(screen.getByText('protected content')).toBeInTheDocument();
        expect(onUnauthenticated).not.toHaveBeenCalled();
    });

    test('renders nothing without a session and redirects', () => {
        mockedUseAuth.useSession.mockReturnValue({
            data: null,
            isPending: false,
            isError: false,
        } as any);
        const onUnauthenticated = vi.fn();

        renderWithClient(
            <SessionGuard onUnauthenticated={onUnauthenticated}>
                <p>protected content</p>
            </SessionGuard>,
        );
        expect(screen.queryByText('protected content')).not.toBeInTheDocument();
        expect(onUnauthenticated).toHaveBeenCalledTimes(1);
    });
});

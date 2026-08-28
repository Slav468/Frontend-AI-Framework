// Behavior-focused tests: survive internal refactors (personas/test-engineer).
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LoginForm } from '../components/login-form';
import { SessionGuard } from '../components/session-guard';
import { useSession } from '../hooks/use-auth';
import * as useAuth from '../hooks/use-auth';

// Mock the hooks module so we control session/login state without network.
vi.mock('../hooks/use-auth');
const mockedUseAuth = vi.mocked(useAuth);

function renderWithClient(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe('LoginForm', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  test('renders field errors returned by the server', async () => {
    mockedUseAuth.useLogin.mockReturnValue({
      mutateAsync: vi.fn().mockRejectedValue({
        payload: { kind: 'validation', fieldErrors: { email: ['Введите email'] } },
      }),
    } as any);

    const user = userEvent.setup();
    renderWithClient(<LoginForm onLogin={() => {}} />);
    await user.click(screen.getByRole('button', { name: /войти/i }));
    expect(await screen.findByText(/введите email/i)).toBeInTheDocument();
  });

  test('fires onLogin on success', async () => {
    mockedUseAuth.useLogin.mockReturnValue({
      mutateAsync: vi.fn().mockResolvedValue({ userId: 'u1', email: 'a@b.c', role: 'user' }),
    } as any);

    const onLogin = vi.fn();
    const user = userEvent.setup();
    renderWithClient(<LoginForm onLogin={onLogin} />);
    await user.type(screen.getByLabelText(/email/i), 'a@b.c');
    await user.type(screen.getByLabelText(/пароль/i), 'password123');
    await user.click(screen.getByRole('button', { name: /войти/i }));
    expect(onLogin).toHaveBeenCalled();
  });
});

describe('SessionGuard', () => {
  test('renders children when a session exists', () => {
    mockedUseAuth.useSession.mockReturnValue({
      data: { userId: 'u1', email: 'a@b.c', role: 'user' },
      isPending: false,
      isError: false,
    } as any);
    const mockUseRouter = vi.fn();
    vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: mockUseRouter }) }));

    renderWithClient(
      <SessionGuard>
        <p>protected content</p>
      </SessionGuard>,
    );
    expect(screen.getByText('protected content')).toBeInTheDocument();
    expect(mockUseRouter).not.toHaveBeenCalled();
  });

  test('renders nothing while authenticating, then redirects', () => {
    mockedUseAuth.useSession.mockReturnValue({
      data: null,
      isPending: false,
      isError: false,
    } as any);
    const replace = vi.fn();
    vi.mock('next/navigation', () => ({ useRouter: () => ({ replace }) }));

    renderWithClient(
      <SessionGuard>
        <p>protected content</p>
      </SessionGuard>,
    );
    expect(screen.queryByText('protected content')).not.toBeInTheDocument();
    expect(replace).toHaveBeenCalledWith('/login');
  });
});

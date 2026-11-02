// Data layer: session query + auth mutations, single-flight refresh, invalidation
// graph. Mirrors skills/api/authentication and skills/react/data-fetching.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authService } from '../api/auth-service';
import { AuthServiceError, type AuthError, type LoginInput, type Session } from '../schema';

export { AuthServiceError };

// One key factory per domain — invalidation is nameable, never string-guessed.
export const authKeys = {
    all: ['auth'] as const,
    session: ['auth', 'session'] as const,
};

// The session is the source of truth for "who am I". Stale-time is deliberate:
// refetching on every focus is an extra /me per keystroke. Pick a window the UX
// can tolerate (here: 5 min, refetch on mount/reconnect otherwise).
export function useSession() {
    return useQuery<Session | null, AuthError>({
        queryKey: authKeys.session,
        queryFn: ({ signal }) => authService.getSession(signal),
        staleTime: 5 * 60_000,
        retry: false, // 401s must not auto-retry (they mean "log out").
    });
}

export function useLogin() {
    const qc = useQueryClient();
    return useMutation<Session, AuthError, LoginInput>({
        mutationFn: (input) => authService.login(input),
        onSuccess: (session) => {
            // Seed the session cache with what the server just returned (no extra /me).
            qc.setQueryData(authKeys.session, session);
        },
        onError: (error) => {
            // 401 from login is unusual but possible; surface the reason.
            if (error instanceof AuthServiceError && error.payload.kind === 'unauthorized') {
                qc.setQueryData(authKeys.session, null);
            }
        },
    });
}

export function useLogout() {
    const qc = useQueryClient();
    return useMutation<void, AuthError>({
        mutationFn: () => authService.logout(),
        onSuccess: () => {
            // Invalidate everything under the auth namespace — session is gone.
            qc.removeQueries({ queryKey: authKeys.all });
        },
    });
}

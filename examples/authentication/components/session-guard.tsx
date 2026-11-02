// A route guard that branches on the auth state machine — never on raw flags.
// The redirect is injected (onUnauthenticated), so the guard stays router-agnostic:
// the app decides whether that is Next.js router.replace, react-router navigate
// or a plain location.assign (skills/api/authorization, skills/ui/empty-states).
'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { useSession } from '../hooks/use-auth';
import type { AuthError } from '../schema';

export function SessionGuard({
    children,
    onUnauthenticated,
}: {
    children: ReactNode;
    onUnauthenticated?: () => void;
}) {
    const { data: session, isPending, isError, error } = useSession();

    // Latest-ref pattern: the effect depends on session state only, so a new
    // inline callback identity cannot re-trigger the redirect every render.
    const redirect = useRef(onUnauthenticated);
    useEffect(() => {
        redirect.current = onUnauthenticated;
    });

    // Redirect only for a *known* empty session. A 403 (forbidden) or a transport
    // failure is an error state: redirecting would rewrite "you can't" into
    // "log in again" — schema.ts keeps 401 and 403 distinct for exactly this reason.
    useEffect(() => {
        if (!isPending && !isError && session === null) {
            (redirect.current ?? (() => window.location.assign('/login')))();
        }
    }, [session, isPending, isError]);

    if (isPending) return null; // authenticating
    if (isError) return <SessionError error={error} />; // unexpected fetch failure
    return session ? <>{children}</> : null; // redirect in flight
}

function SessionError({ error }: { error: AuthError | null }) {
    const forbidden = error?.kind === 'forbidden';
    return (
        <div role='alert'>
            <p>
                {forbidden
                    ? 'Недостаточно прав для просмотра этой страницы.'
                    : 'Не удалось проверить сессию. Проверьте соединение.'}
            </p>
            {!forbidden && (
                <button
                    type='button'
                    onClick={() => window.location.reload()}
                >
                    Повторить
                </button>
            )}
        </div>
    );
}

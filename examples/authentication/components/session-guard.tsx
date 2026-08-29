// A route guard that branches on the auth state machine — never on raw flags.
// The redirect is injected (onUnauthenticated), so the guard stays router-agnostic:
// the app decides whether that is Next.js router.replace, react-router navigate
// or a plain location.assign (skills/api/authorization, skills/ui/empty-states).
'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { useSession } from '../hooks/use-auth';

export function SessionGuard({
  children,
  onUnauthenticated,
}: {
  children: ReactNode;
  onUnauthenticated?: () => void;
}) {
  const { data: session, isPending, isError } = useSession();

  // Latest-ref pattern: the effect depends on session state only, so a new
  // inline callback identity cannot re-trigger the redirect every render.
  const redirect = useRef(onUnauthenticated);
  useEffect(() => {
    redirect.current = onUnauthenticated;
  });

  // Redirect only when we *know* there's no session; while loading, render
  // nothing (avoids flashing the public page then swapping).
  useEffect(() => {
    if (!isPending && !session) {
      (redirect.current ?? (() => window.location.assign('/login')))();
    }
  }, [session, isPending]);

  if (isPending) return null; // authenticating
  if (isError) return <SessionError />; // unexpected fetch failure
  return session ? <>{children}</> : null; // redirect in flight
}

function SessionError() {
  return (
    <div role="alert">
      <p>Не удалось проверить сессию. Проверьте соединение.</p>
      <button type="button" onClick={() => window.location.reload()}>
        Повторить
      </button>
    </div>
  );
}

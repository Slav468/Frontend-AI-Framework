// A route guard that branches on the auth state machine — never on raw flags.
// Mirrors skills/api/authorization (hide vs disable) and skills/ui/empty-states.
'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useSession } from '../hooks/use-auth';

// Authenticated users proceed; everyone else is sent to login. 401 (no session)
// and 403 (forbidden) are distinct states with distinct UIs.
export function SessionGuard({ children }: { children: React.ReactNode }) {
  const { data: session, isPending, isError } = useSession();
  const router = useRouter();

  // Redirect to login only when we *know* there's no session; while loading,
  // render nothing (avoids flashing the public page then swapping).
  useEffect(() => {
    if (!isPending && !session) {
      router.replace('/login');
    }
  }, [session, isPending, router]);

  if (isPending) return null; // authenticating
  if (isError) return <SessionError />; // unexpected fetch failure
  return session ? <>{children}</> : null; // forbidden/redirect in flight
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

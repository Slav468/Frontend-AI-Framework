// The service owns transport, taxonomy and cancellation. Components never see fetch().
// Demonstrates: cookie sessions (no secrets in JS), single-flight 401 refresh, 401≠403.
import { AuthServiceError, sessionSchema, type LoginInput, type Session } from '../schema';

const BASE = '/api/auth';
const TIMEOUT_MS = 10_000;

// Module-level single-flight refresh gate. The classic 401 bug: every parallel
// request that finds the session expired fires its own refresh, logging the user
// out N times. Only one refresh happens; the rest queue behind it (skills/api/authentication).
let currentRefresh: Promise<void> | null = null;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
    // Timeout + external abort, combined manually (AbortSignal.any is modern;
    // manual wiring keeps the example dependency-light).
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    const signal = init?.signal ?? controller.signal;
    const external = init?.signal;
    const onAbort = () => controller.abort();
    external?.addEventListener('abort', onAbort);

    try {
        const response = await fetch(`${BASE}${path}`, {
            ...init,
            signal,
            headers: { 'Content-Type': 'application/json', ...init?.headers },
            // Cookies ride along automatically for same-origin /api/auth (httpOnly sessions).
        });

        if (response.status === 401) {
            throw new AuthServiceError({
                kind: 'unauthorized',
                reason: response.headers.get('x-reason') ?? undefined,
            });
        }
        if (response.status === 403) {
            throw new AuthServiceError({ kind: 'forbidden' });
        }
        if (response.status === 422) {
            const body = (await response.json().catch(() => ({}))) as {
                errors?: Record<string, string[]>;
            };
            throw new AuthServiceError({ kind: 'validation', fieldErrors: body.errors ?? {} });
        }
        if (!response.ok) {
            // 5xx are transport errors the caller may retry.
            throw new AuthServiceError({ kind: 'transport', retryable: response.status >= 500 });
        }
        if (response.status === 204) {
            // 204 No Content (e.g. POST /refresh) carries no body: parsing it as JSON
            // raised a bogus transport error and broke the single-flight refresh.
            return undefined as T;
        }
        return (await response.json()) as Promise<T>;
    } catch (e) {
        if (e instanceof AuthServiceError) throw e;
        // Network/timeout failures become typed transport errors, never raw TypeErrors.
        throw new AuthServiceError({ kind: 'transport', retryable: true });
    } finally {
        clearTimeout(timer);
        external?.removeEventListener('abort', onAbort);
    }
}

/** Single-flight refresh: ensures exactly one refresh runs at a time. */
export async function refreshSession(signal?: AbortSignal): Promise<void> {
    if (currentRefresh) return currentRefresh;
    currentRefresh = (async () => {
        try {
            await request<void>('/refresh', { method: 'POST', signal });
        } finally {
            currentRefresh = null;
        }
    })();
    await currentRefresh;
}

/** Retry once after a 401, provided a refresh is not already in flight. */
export async function withAuthRetry<T>(
    fn: (signal?: AbortSignal) => Promise<T>,
    signal?: AbortSignal,
): Promise<T> {
    try {
        return await fn(signal);
    } catch (e) {
        if (e instanceof AuthServiceError && e.payload.kind === 'unauthorized') {
            await refreshSession(signal);
            return fn(signal); // one retry after refresh
        }
        throw e;
    }
}

export const authService = {
    // login sets the session cookie server-side; nothing stored in JS.
    async login(input: LoginInput, signal?: AbortSignal): Promise<Session> {
        // Validate on the client for fast feedback, again at the boundary.
        const raw = await request<unknown>('/login', {
            method: 'POST',
            body: JSON.stringify(input),
            signal,
        });
        return sessionSchema.parse(raw);
    },

    // GET /me — the session probe used to gate protected UI.
    async getSession(signal?: AbortSignal): Promise<Session | null> {
        return withAuthRetry(
            (sig) =>
                request<unknown>('/me', { signal: sig }).then((raw) => sessionSchema.parse(raw)),
            signal,
        ).catch((e) => {
            // 401 here means "not logged in" — a valid state, not an exception to show.
            if (e instanceof AuthServiceError && e.payload.kind === 'unauthorized') return null;
            throw e;
        });
    },

    async logout(signal?: AbortSignal): Promise<void> {
        await request<void>('/logout', { method: 'POST', signal });
    },
};

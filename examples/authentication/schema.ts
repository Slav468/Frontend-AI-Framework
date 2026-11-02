// Single source of truth: runtime schemas; TS types are derived, never hand-written.
import { z } from 'zod';

// A session, or nothing — kept on the client so UI can branch without a prop drill.
// (With httpOnly cookies the source of truth is the server; this is the cached hint.)
export const sessionSchema = z.object({
    userId: z.string().min(1),
    email: z.email(),
    role: z.enum(['user', 'admin']).default('user'),
});
export type Session = z.infer<typeof sessionSchema>;

export const loginInput = z.object({
    email: z.email(),
    password: z.string().min(8),
});
export type LoginInput = z.infer<typeof loginInput>;

// Error taxonomy — the only error shape that leaves the service layer.
// 401 and 403 are NOT the same thing (see skills/api/authentication):
//   unauthorized  → no/ expired session      → redirect to login
//   forbidden     → authenticated but not allowed → "you can't", not "log in again"
export type AuthError =
    | { kind: 'unauthorized'; reason?: string }
    | { kind: 'forbidden' }
    | { kind: 'validation'; fieldErrors: Record<string, string[]> }
    | { kind: 'transport'; retryable: boolean };

export class AuthServiceError extends Error {
    constructor(
        public readonly payload: AuthError,
        options?: { cause?: unknown },
    ) {
        super(`auth service: ${payload.kind}`, options);
    }
}

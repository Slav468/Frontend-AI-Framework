---
name: Secure Session Management
description: Harden cookie-based sessions — HttpOnly, Secure, SameSite, __Host- prefixes, short lifetimes, rotation, and invalidation.
tier: extended
tags:
    - security
    - session
    - cookies
    - auth
---

# Secure Session Management

Browser storage is accessible to any script running on the origin. Session tokens must live in cookies with strict attributes, short lifetimes, and reliable invalidation.

## When To Use

- Implementing or reviewing login sessions, cookie attributes, refresh rotation, logout.
- Hardening findings mention token storage, cookie flags, or session lifetimes.

## Rules

- **Session cookies must be `HttpOnly`.** Prevents JavaScript (and thus XSS) from reading the token.
- **Session cookies must be `Secure`.** Sent only over HTTPS.
- **Session cookies must use `SameSite=Strict` or `SameSite=Lax`.** Prevents CSRF on state-changing requests; prefer `Strict` for session cookies.
- **Use the `__Host-` prefix.** `__Host-session` tells browsers to never send the cookie cross-origin and requires `Secure`, `Path=/`, no `Domain` — stronger isolation.
- **Short access token lifetime.** 5–15 minutes for access tokens; refresh tokens can live longer but must be rotated.
- **Rotate refresh tokens.** Every refresh issues a new refresh token and invalidates the previous one; reuse = suspected theft → revoke all sessions for that user.
- **Invalidate on logout, password change, email change, and MFA reset.** Clear all cookies and server-side sessions.
- **Bind session to secondary signals optionally.** IP address or User-Agent changes can trigger step-up auth or re-authentication.
- **Never store sessions in localStorage / sessionStorage.** These are readable by any script on the page.
- **Set `path=/` and avoid `Domain`.** Limits cookie scope to the exact origin.
- **Protect against session fixation.** Issue a new session ID after login and after any privilege-level change; never reuse a pre-authentication session ID.
- **Enforce idle and absolute timeouts.** Idle timeout ends the session after inactivity; absolute timeout forces re-auth regardless of activity.
- **Clear client state on logout.** Send `Clear-Site-Data: "cache", "cookies", "storage"` and `Cache-Control: no-store` on responses containing session data.

## Examples

### Bad — session in localStorage, no cookie flags

```ts
// NEVER DO THIS
localStorage.setItem('token', accessToken);
// Any XSS payload can now read and exfiltrate the token
```

### Good — hardened session cookie

```ts
// Set-Cookie: __Host-session=abc123; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=900
const cookie = `__Host-session=${sessionId}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=900`;
res.setHeader('Set-Cookie', cookie);

// Refresh rotation: issue new token + new refresh cookie, invalidate old
async function refresh(refreshToken: string) {
    const existing = await redis.get(`refresh:${refreshToken}`);
    if (!existing) {
        // Reuse detected — possible theft
        await redis.del(`refresh:${refreshToken}`);
        await revokeAllSessions(existing?.userId);
        throw new Error('Invalid refresh token');
    }

    const newRefresh = crypto.randomBytes(32).toString('hex');
    await redis.setex(`refresh:${newRefresh}`, 60 * 60 * 24 * 7, existing.userId);
    await redis.del(`refresh:${refreshToken}`);

    return { accessToken: signAccessToken(existing.userId), refreshToken: newRefresh };
}
```

## Checkpoints

- [ ] Session cookies use `HttpOnly`, `Secure`, and `SameSite=Strict` (or `Lax`).
- [ ] Session cookie name uses `__Host-` prefix where supported.
- [ ] Access tokens are short-lived (5–15 min).
- [ ] Refresh tokens are rotated on every use; reuse triggers full session revocation.
- [ ] Logout, password change, and email change invalidate all server-side sessions and clear cookies.
- [ ] No session tokens are stored in `localStorage` or `sessionStorage`.
- [ ] Session cookies use `Path=/` and do not set a broad `Domain`.
- [ ] A new session ID is issued after login and privilege changes (fixation protection).
- [ ] Idle and absolute session timeouts are enforced server-side.
- [ ] Logout sends `Clear-Site-Data` and `Cache-Control: no-store`.

## Done-when

- DevTools shows session cookies with `HttpOnly`/`Secure`/`SameSite`/`__Host-` attributes, logout clears cookies plus server state, and refresh-token reuse revokes all of
  that user's sessions.

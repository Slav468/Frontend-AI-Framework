---
name: Session Lifecycle Management
description: Secure session ID generation, entropy, fixation protection, timeouts, reauthentication, and session termination.
tier: extended
tags:
    - security
    - session
    - auth
    - cookies
---

# Session Lifecycle Management

A session is only as strong as its identifier and its lifetime. Weak session IDs, fixation, and missing timeouts allow hijacking and prolonged unauthorized access.

## When To Use

- Building login/logout, session stores, or step-up reauthentication flows.
- Reviewing session identifier strength, timeouts, rotation or fixation behavior.

## Rules

- **Generate session IDs with high entropy.** At least 128 bits of randomness (e.g., `crypto.randomBytes(16)`), unpredictable, and unique per session.
- **Session ID name and content.** Use a non-descriptive cookie name (not `sessionid`, `php sessid`, etc.); the ID value must contain no user data or predictable
  structure.
- **Protect against session fixation.** Issue a new session ID after login, after privilege escalation, and after any authentication state change; never reuse a
  pre-authentication ID.
- **Enforce idle and absolute timeouts.** Idle timeout ends the session after inactivity; absolute timeout forces re-authentication regardless of activity (e.g., 8–24
  hours).
- **Reauthenticate after risk events.** Require password or MFA re-entry on password change, email change, new device/IP, account recovery, or suspicious activity.
- **Terminate sessions explicitly.** Logout clears all cookies and server-side session state; send `Clear-Site-Data` and `Cache-Control: no-store`.
- **Session ID treated as user input.** Never trust a session ID from the client without server-side validation; regenerate on any anomaly.
- **Multiple cookies considered.** If using several cookies, bind them to the same session and invalidate all on logout or suspicious activity.

## Examples

### Bad — predictable session ID

```ts
// NEVER DO THIS — guessable, low entropy
const sessionId = Math.random().toString(36).slice(2);
res.cookie('sessionid', sessionId);
```

### Good — high entropy session ID

```ts
import crypto from 'crypto';
const sessionId = crypto.randomBytes(16).toString('base64url');
res.cookie('__Host-session', sessionId, {
    httpOnly: true,
    secure: true,
    sameSite: 'strict',
    path: '/',
    maxAge: 1000 * 60 * 60 * 8, // 8 hours absolute
});
```

### Good — fixation protection on login

```ts
async function login(userId: string, credentials: Credentials) {
    const oldSessionId = getCurrentSessionId();
    await validateCredentials(credentials);

    // Destroy the pre-auth session to prevent fixation
    await redis.del(`sess:${oldSessionId}`);

    // Issue a brand-new session ID after successful auth
    const newSessionId = crypto.randomBytes(16).toString('base64url');
    await redis.setex(`sess:${newSessionId}`, 60 * 60 * 8, userId);
    setSessionCookie(newSessionId);
}
```

## Checkpoints

- [ ] Session IDs have ≥128 bits of entropy (crypto.randomBytes or equivalent).
- [ ] Session cookie names are non-descriptive and contain no user data.
- [ ] New session ID issued after login and privilege changes (fixation protection).
- [ ] Idle timeout ends inactive sessions; absolute timeout forces periodic re-auth.
- [ ] Reauthentication required for password/email changes, new devices, and risk events.
- [ ] Logout clears all session cookies and server-side session state.
- [ ] Session IDs from clients are validated server-side, never trusted blindly.

## Done-when

- Session IDs are crypto-random with ≥128 bits of entropy, login rotates the pre-auth ID, idle/absolute timeouts end sessions server-side, and risk events force
  reauthentication — each verified by a scripted test.

---
name: Secure Error Handling
description: Prevent information leakage through error messages, stack traces, and unhandled exceptions; fail safely without exposing internals.
tier: core
tags:
    - security
    - javascript
    - typescript
    - node
category: security
allowed-tools: [browser-use, cline]
---

# Secure Error Handling

Client-facing error messages must never reveal internals: stack traces, file paths, database schema, dependency versions, or third-party provider details. Log the full
context server-side; return only what the user needs.

## When To Use

- Designing API error responses or a global exception boundary.
- Reviewing responses/logs for stack traces, internal paths, or user-enumeration oracles.

## Rules

- **Never return raw exceptions to the client.** Catch at the boundary and map to a generic message (`Something went wrong`, `Invalid request`, `Resource not found`).
- **No stack traces in HTTP responses.** Strip them before sending; preserve them only in server-side logs.
- **No user enumeration.** Login, password reset, and registration must return the same generic response whether the account exists or not.
- **No internal paths or IPs.** Error messages must not leak `__dirname`, `process.cwd()`, container hostnames, or internal service addresses.
- **Handle async errors safely.** Every `await` is wrapped in `try/catch`; every promise chain has a terminal `.catch`. Never silence errors with an empty `catch {}`.
- **Return typed error results.** Prefer structured error objects over throwing for control flow; the caller decides how to handle a failure.
- **Handle unhandled rejections.** Attach `process.on('unhandledRejection')` / `window.onerror` handlers that log safely and do not crash the app exposing debug info.
- **Log server-side with context.** Include request ID, timestamp, and sanitized input; never log passwords, tokens, or PII.

## Examples

### Bad — leaks internals

```ts
app.get('/api/user/:id', async (req, res) => {
    const user = await db.query(`SELECT * FROM users WHERE id = ${req.params.id}`);
    // If query throws, Express sends the raw stack trace with SQL and table names
    res.json(user);
});
```

### Good — generic client message, detailed server log

```ts
app.get('/api/user/:id', async (req, res) => {
    try {
        const user = await db.getUserById(req.params.id);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json(user);
    } catch (err) {
        const requestId = req.headers['x-request-id'] as string;
        logger.error({ requestId, err, path: req.path }, 'user lookup failed');
        res.status(500).json({ error: 'Something went wrong' });
    }
});
```

### Bad — user enumeration via different messages

```ts
if (userExists(email)) {
    res.status(400).json({ error: 'Email already registered' }); // attacker learns email exists
} else {
    res.status(200).json({ error: 'OK' });
}
```

### Good — identical response either way

```ts
res.status(200).json({ error: 'If an account exists, a reset link was sent' });
```

## Checkpoints

- [ ] All API error responses contain only generic, user-safe messages.
- [ ] Stack traces and internal paths never reach the browser.
- [ ] Auth/registration/password-reset endpoints do not distinguish existing vs non-existing accounts.
- [ ] Unhandled rejections are caught and logged without leaking debug info to clients.
- [ ] Logs exclude secrets, tokens, passwords, and PII.
- [ ] Every async function has a `try/catch` boundary; no empty `catch {}` blocks.
- [ ] Errors are returned as typed results, not thrown for control flow.

## Done-when

- Forced failures (bad input, dependency down) return generic client messages while the server log carries full context keyed by a request ID, and auth flows give no
  account-existence oracle.

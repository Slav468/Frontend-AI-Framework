---
name: Client-Side Logic Boundaries
description: Never trust the browser — business rules, authorization, and security decisions run server-side; the client is a hostile runtime.
tier: core
tags:
    - security
    - javascript
    - typescript
    - frontend
---

# Client-Side Logic Boundaries

The browser is a hostile runtime: users can inspect, modify, and replay any client-side code, storage, or network request. Security decisions must never depend on
client-enforced checks.

## When To Use

- Designing authorization/validation flows or reviewing API trust boundaries.
- A feature's gate exists only in UI state (disabled button, hidden route, client check).

## Rules

- **Never rely on client-side validation for security.** Client-side checks are for UX only; the server must re-validate every input, authorization, and ownership claim.
- **Never trust the client for business logic.** Pricing, discounts, inventory, permissions, and access control are computed server-side; the UI only reflects what the
  server allows.
- **Never hand-build serialization.** Do not build JSON or XML by string concatenation; use `JSON.stringify` / `JSON.parse` or a schema-validated library to avoid
  injection.
- **Always return JSON with an object on the outside.** Wrap responses in an object (`{ "result": [...] }`) — never return a bare array (`[...]`) to prevent JSON
  hijacking in older browsers.
- **Treat all services as directly callable.** Assume a user can call any endpoint directly, not just through your UI; validate inputs and auth on every request.
- **Never send secrets to the client.** API keys, signing keys, and credentials never ship in the browser bundle, `NEXT_PUBLIC_*`, or localStorage.
- **Assume the client is bypassable.** If a security decision is ambiguous, make it server-side; the client is a presentation layer, not a trust boundary.

## Examples

### Bad — authorization in UI only

```tsx
// NEVER DO THIS — user can remove the disabled attribute and call the endpoint
<button
    disabled={!user.isAdmin}
    onClick={deleteUser}
>
    Delete
</button>
// The API endpoint has no auth check of its own
```

### Good — server enforces, client only reflects

```tsx
// Client shows/hides based on server-provided capabilities
<button
    disabled={!capabilities.canDeleteUser}
    onClick={deleteUser}
>
    Delete
</button>;

// API route validates ownership and role independently
export async function DELETE(req: Request) {
    const user = await getAuthenticatedUser(req); // server-side
    const target = await db.getUser(req.params.id);
    if (!user.canDelete(target)) {
        return new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403 });
    }
    await db.deleteUser(target.id);
    return new Response(JSON.stringify({ ok: true }));
}
```

### Bad — bare array JSON (JSON hijacking)

```ts
// NEVER DO THIS — older browsers can read this via Array constructor override
return res.json([
    { id: 1, name: 'Alice' },
    { id: 2, name: 'Bob' },
]);
```

### Good — object wrapper

```ts
return res.json({
    users: [
        { id: 1, name: 'Alice' },
        { id: 2, name: 'Bob' },
    ],
});
```

## Checkpoints

- [ ] No security or authorization decision depends solely on client-side code.
- [ ] Server re-validates all inputs, permissions, and ownership on every request.
- [ ] No hand-built JSON/XML serialization; use framework serializers.
- [ ] All JSON responses wrap data in an outer object, never a bare array.
- [ ] No secrets (API keys, signing keys) in client bundles or env exposed to the browser.
- [ ] All API endpoints are protected as if called directly by a malicious user.

## Done-when

- Every mutating endpoint independently enforces auth, ownership and input validation (confirmed by direct calls bypassing the UI), and the UI only reflects
  server-provided capabilities.

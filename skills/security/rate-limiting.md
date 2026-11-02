---
name: Rate Limiting
description: Protect authentication, password reset, and mutation endpoints from brute-force and abuse with per-client and per-user limits.
tier: extended
tags:
    - security
    - api
    - nextjs
    - node
---

# Rate Limiting

Apply rate limits at the edge (middleware, API gateway, or route handler) so attackers cannot brute-force login, password reset, 2FA, or state-changing endpoints.

## When To Use

- Shipping or reviewing auth, password reset, 2FA or paid/state-changing endpoints.
- Abuse or brute-force attempts observed; a security checklist requires throttling coverage.

## Rules

- **Limit auth endpoints:** login, register, password reset, magic link, 2FA verification — per IP and per identifier (email/phone).
- **Limit mutations:** POST/PUT/DELETE on user data, payments, exports, invitations — per authenticated user and per IP.
- **Use two keys, not just IP.** Behind a proxy/NAT, IP alone blocks legitimate users and fails to stop attackers sharing an egress IP. Combine `X-Forwarded-For` (trusted
  proxy only) with `userId` or `sessionId` when available.
- **Return 429 with `Retry-After`.** Tell the client when they can retry, but do not reveal the exact limit or remaining count in a way that aids probing.
- **Different limits per endpoint.** Login: 5–10 attempts per 15 min per IP + per email. Password reset: 3 per hour per email. General API: 100–300 req/min per user.
- **Use a shared store.** Redis or equivalent so limits apply across instances; in-memory is acceptable only for single-instance dev.
- **Fail closed.** If the rate-limit store is unreachable, reject requests rather than letting them through unthrottled.
- **Do not reveal which factor triggered the limit.** Generic `Too many requests` message for all 429 responses.
- **Detect credential stuffing.** Check passwords against known breached lists (e.g., HaveIBeenPwned Pwned Passwords API) on login and registration; force reset on match.
- **Apply progressive delays.** After N failed attempts, increase the cooldown exponentially instead of a hard block, slowing brute-force without locking out legitimate
  users.
- **Add bot management.** Deploy CAPTCHA / Turnstile / reCAPTCHA after suspicious behavior patterns; challenge before allowing further mutation attempts.

## Examples

### Bad — no limit, IP only, easily bypassed

```ts
// Next.js middleware: no rate limiting at all
export function middleware(request: NextRequest) {
    return NextResponse.next();
}
```

### Good — per-IP + per-user with Redis-backed store

```ts
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const ratelimit = new Ratelimit({
    redis: new Redis({ url: process.env.UPSTASH_REDIS_REST_URL }),
    limiter: Ratelimit.slidingWindow(10, '15 m'),
});

export async function POST(req: Request) {
    const ip = req.headers.get('x-forwarded-for') ?? 'unknown';
    const body = await req.json();
    const identifier = `${ip}:${body.email}`; // per IP + per email

    const { success, limit, remaining, reset } = await ratelimit.limit(identifier);

    if (!success) {
        return new Response(JSON.stringify({ error: 'Too many requests. Try again later.' }), {
            status: 429,
            headers: {
                'Content-Type': 'application/json',
                'Retry-After': String(Math.max(0, (reset - Date.now()) / 1000)),
            },
        });
    }

    // ... proceed
}
```

## Checkpoints

- [ ] Login, register, password reset, and 2FA endpoints are rate-limited.
- [ ] Rate limit key combines IP (from trusted proxy) and user/session identifier.
- [ ] Responses return 429 with `Retry-After`, not 200 with an error body.
- [ ] Store is shared across instances (Redis or equivalent); single-instance in-memory only in dev.
- [ ] Store failure rejects requests (fail closed), not opens them.
- [ ] 429 messages are generic and do not reveal limit configuration.
- [ ] Passwords are checked against breached-credential lists on login/register.
- [ ] Progressive delays (exponential cooldown) apply after repeated failures.
- [ ] Bot management (CAPTCHA/Turnstile) challenges suspicious clients.

## Done-when

- A scripted burst against login returns 429 with `Retry-After` inside the configured window, limits hold across instances, and pulling the rate-limit store fails closed
  instead of open.

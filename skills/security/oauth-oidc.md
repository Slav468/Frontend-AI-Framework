---
name: OAuth 2.0 / OIDC Integration
description: Implement secure third-party authentication flows — authorization code with PKCE, state parameter, token handling, and logout.
tier: extended
tags:
    - security
    - auth
    - oauth
    - oidc
    - nextjs
---

# OAuth 2.0 / OIDC Integration

Use the Authorization Code Flow with PKCE for browser-based clients. Never use Implicit Flow. Treat the browser as hostile: tokens must never live in `localStorage` or
`sessionStorage`.

## When To Use

- Integrating "Login with X" or any third-party identity provider (OAuth 2.0 / OIDC).
- Reviewing or migrating an auth flow (implicit → code+PKCE) or its token storage.

## Rules

- **Always use Authorization Code Flow + PKCE.** Public clients (SPAs, mobile) cannot keep secrets, so PKCE replaces client secret.
- **Use the `state` parameter.** Bind it to the user's session and verify it on callback to prevent CSRF on the OAuth flow.
- **Use `code_verifier` with high entropy.** Generate with `crypto.randomBytes(32)` and store in the session until callback.
- **Validate ID tokens.** Check `iss` (issuer), `aud` (audience), `exp`, and signature. Do not trust the payload without verifying the JWT signature against the
  provider's JWKS.
- **Store tokens in httpOnly cookies.** Access and refresh tokens must never be accessible to JavaScript (`localStorage` = XSS theft vector).
- **Rotate refresh tokens.** Issue a new refresh token on each use; invalidate the previous one. Detect reuse as potential token theft.
- **Implement logout properly.** Clear cookies server-side and, where supported, redirect to the provider's end-session endpoint.
- **Scope minimally.** Request only the scopes you need (`openid`, `profile`, `email`); avoid `offline_access` unless you truly need refresh tokens.
- **Handle errors gracefully.** `error=access_denied`, `error=unauthorized_client`, and missing `code` must not leak stack traces.
- **Bind tokens to the client (DPoP / mTLS).** Use DPoP proof or mutual TLS so a stolen access token cannot be replayed from a different client.
- **Rotate JWKS.** Periodically refresh the provider's public key set; cache with a short TTL and handle key rollover gracefully.

## Examples

### Bad — Implicit Flow, tokens in localStorage

```ts
// NEVER DO THIS
const url = `https://provider.com/oauth/authorize?response_type=token&client_id=...&redirect_uri=...`;
// Token in URL fragment → accessible to JS → XSS steals it
```

### Good — Authorization Code + PKCE, httpOnly cookies

```ts
// 1. Initiate login
const codeVerifier = crypto.randomBytes(32).toString('base64url');
const codeChallenge = sha256(codeVerifier).toString('base64url');
const state = crypto.randomBytes(16).toString('hex');

// Save in session (server-side)
await setSession('oauth', { codeVerifier, state, returnTo: '/dashboard' });

const authUrl = new URL('https://provider.com/oauth/authorize');
authUrl.searchParams.set('response_type', 'code');
authUrl.searchParams.set('client_id', process.env.OAUTH_CLIENT_ID);
authUrl.searchParams.set('redirect_uri', process.env.OAUTH_REDIRECT_URI);
authUrl.searchParams.set('scope', 'openid profile email');
authUrl.searchParams.set('code_challenge', codeChallenge);
authUrl.searchParams.set('code_challenge_method', 'S256');
authUrl.searchParams.set('state', state);

return redirect(authUrl.toString());

// 2. Callback — verify state, exchange code for tokens, set httpOnly cookies
export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const code = searchParams.get('code');
    const returnedState = searchParams.get('state');
    const error = searchParams.get('error');

    if (error) {
        return redirect('/auth/error?code=' + encodeURIComponent(error));
    }

    const session = await getSession();
    if (returnedState !== session.oauth?.state) {
        return new Response(JSON.stringify({ error: 'Invalid state' }), { status: 400 });
    }

    const tokenResponse = await fetch('https://provider.com/oauth/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            grant_type: 'authorization_code',
            code,

            redirect_uri: process.env.OAUTH_REDIRECT_URI,
            client_id: process.env.OAUTH_CLIENT_ID,
            code_verifier: session.oauth.codeVerifier,
        }),
    });

    const tokens = await tokenResponse.json();

    // Validate ID token signature, iss, aud here (omitted for brevity)

    // Set httpOnly cookies — JS cannot read them
    const cookieOpts = {
        httpOnly: true,
        secure: true,
        sameSite: 'lax' as const,
        path: '/',
    };

    return new Response(null, {
        status: 302,
        headers: {
            Location: session.oauth.returnTo ?? '/',
            'Set-Cookie': [
                `access_token=${tokens.access_token}; ${serializeCookie(cookieOpts)}`,
                `refresh_token=${tokens.refresh_token}; ${serializeCookie({ ...cookieOpts, maxAge: 60 * 60 * 24 * 7 })}`,
            ].join(', '),
        },
    });
}
```

## Checkpoints

- [ ] Authorization Code Flow + PKCE is used; Implicit Flow is not present.
- [ ] `state` parameter is generated, stored server-side, and verified on callback.
- [ ] `code_verifier` has high entropy and is bound to the session.
- [ ] ID tokens are verified: signature, issuer, audience, expiration.
- [ ] Access and refresh tokens are stored in httpOnly cookies, never in localStorage/sessionStorage.
- [ ] Refresh tokens are rotated on use; reuse is detected and revoked.
- [ ] Logout clears cookies and redirects to provider end-session where available.
- [ ] OAuth error responses do not leak internals.
- [ ] Tokens are bound to the client device (DPoP or mTLS).
- [ ] Provider JWKS are refreshed periodically with short cache TTL.

## Done-when

- The full login round-trip works with code+PKCE, tokens live only in httpOnly cookies (confirmed in DevTools), a tampered `state` rejects the callback, and logout kills
  the local session plus the provider session where supported.

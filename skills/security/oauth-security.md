---
name: OAuth and OpenID Security Best Practices
description: Deep-dive into OAuth 2.0 and OpenID Connect security considerations for frontend applications
tier: extended
tags:
    - security
    - oauth
    - openid
    - authentication
---

# OAuth and OpenID Security Best Practices

OAuth 2.0 and OpenID Connect (OIDC) are the standard protocols for delegation and authentication
in modern web applications. However, frontend implementations are prone to several well-documented security pitfalls.

## When To Use

- Implementing OAuth 2.0 or OpenID Connect authentication in a frontend application
- Handling authorization codes, access tokens, refresh tokens, or ID tokens on the client
- Reviewing existing OAuth flows for security vulnerabilities
- Designing token storage and refresh strategies for SPAs

## Common Vulnerabilities

### 1. Redirect URI Mismatch

When the redirect URI registered with the authorization server doesn't exactly match the URI used in the
authentication request, an attacker can intercept the authorization code.

#### Prevention

- Register exact redirect URIs including protocol, host, and port
- Use strict URI matching on the server side
- Never use wildcard or partial URIs in production

```javascript
// ❌ Vulnerable: partial match allowed
const redirectUri = 'https://app.example.com/callback';

// ✅ Safe: exact match registered with authorization server
const redirectUri = 'https://auth.example.com/callback';
```

### 2. State Parameter Missing or Predictable

The `state` parameter prevents CSRF and replay attacks. Omitting it or using a predictable value undermines the protection.

#### Prevention

- Always generate a cryptographically random `state` value
- Include user session identifier or a nonce in the state
- Validate the state parameter exactly matches on callback

```javascript
// ❌ Vulnerable: predictable state
const state = userId + timestamp;

// ✅ Safe: cryptographically random
const state = randomBytes(32).toString('base64');
```

### 3. PKCE Not Used

PKCE (Proof Key for Code Exchange) prevents authorization code interception attacks. Without PKCE, if an authorization code is intercepted, it can be exchanged for tokens.

#### Prevention

- Always use PKCE with the authorization code flow
- Generate a high-entropy code verifier and challenge
- Use S256 method for the challenge

```javascript
// Generate code verifier
const verifier = randomBytes(32)
    .toString('base64')
    .replace(/+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

// Generate code challenge
const challenge = await (
    await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
)
    .then((h) => Buffer.from(h).toString('base64'))
    .replace(/+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

// Use in authorization request
authorizeUrl += `&code_challenge=${challenge}&code_challenge_method=S256`;
```

### 4. Token Storage in LocalStorage

Access tokens stored in `localStorage` are accessible to any XSS-vulnerable script.

#### Prevention

- Use `httpOnly` cookies for access tokens when possible
- If using browser storage, prefer `sessionStorage` over `localStorage`
- Implement token rotation and refresh token rotation
- Set appropriate `SameSite` and `Secure` cookie attributes

```javascript
// ❌ Vulnerable: token in localStorage
localStorage.setItem('access_token', token);

// ✅ Better: token in sessionStorage (lost on tab close)
sessionStorage.setItem('access_token', token);

// ✅ Best: httpOnly cookie set by server
// Set-Cookie: access_token=httponly; Secure; SameSite=Strict;
```

## Token Exchange Security

### Authorization Code Flow with PKCE (Recommended)

1. Client generates code verifier/challenge
2. Client directs user to authorization server
3. User authenticates and is redirected back with authorization code
4. Client exchanges code + verifier for tokens
5. Client stores tokens securely

### Implicit Flow Deprecation

The implicit flow (direct token exchange without code exchange) is deprecated due to:

- Tokens exposed in URL fragment
- No PKCE support in older clients
- Refresh token unavailability
- Recommendation: Always use authorization code flow with PKCE

## Checkpoints

- [ ] All OAuth implementations use PKCE
- [ ] Redirect URIs are exact matches, no wildcards
- [ ] `state` parameter is cryptographically random and validated
- [ ] Tokens are not stored in `localStorage` without additional protections
- [ ] Token exchange uses HTTPS with valid certificates
- [ ] Token revocation mechanism is implemented
- [ ] Session timeout and silent refresh are configured

## Done-when

- Every OAuth flow includes PKCE with S256 challenge
- Redirect URIs are validated exactly on the server
- State parameter uses `crypto.getRandomValues` or equivalent
- Tokens are stored securely (httpOnly cookies or sessionStorage with safeguards)
- No token secrets are hardcoded in client bundles
- Authentication state is verified server-side on critical operations

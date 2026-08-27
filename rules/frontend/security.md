# Frontend Security Rules

Security baseline for client-side code.

## XSS

- Never inject raw HTML from user/API input without sanitizing (`dangerouslySetInnerHTML` / `innerHTML` are red flags — justify or avoid).
- Rely on the framework's default escaping; don't bypass it for convenience.

## Auth & Secrets

- Never store tokens/secrets in `localStorage` if a more secure option (httpOnly cookies) is available for the project's auth model.
- Never commit API keys or secrets into frontend code — anything shipped to the browser is public.

## Requests

- Validate/sanitize all user input client-side for UX, but never rely on it as the security boundary — server must re-validate.
- Use HTTPS-only endpoints; set proper CORS expectations rather than disabling CORS checks to make something 'work'.

## Dependencies

- Avoid pulling in unmaintained/unaudited packages for security-sensitive functionality (auth, crypto, payments).

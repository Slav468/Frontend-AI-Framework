---
name: HTML Security
description: Patterns for writing secure HTML — XSS prevention, form security, CSP, clickjacking, input constraints.
tags:
  - html
---

# HTML Security

Patterns for writing secure HTML that resists common client-side attacks.

## XSS Prevention

- Never interpolate user-generated content directly into `innerHTML`
- Escape user content before rendering (use `DOMPurify.sanitize()` if `innerHTML` is unavoidable)
- Always set `rel="noopener noreferrer"` on `target="_blank"` links

```html
<!-- ✅ Good: safe external link -->
<a
    href="https://example.com"
    target="_blank"
    rel="noopener noreferrer"
>
    External site
</a>
```

## Form Security

- Do not trust client-side validation as a security boundary
- Use `.html` file extensions for form `action` URLs only when server-controlled
- Always use `POST` method for forms that modify state
- Apply `autocomplete="off"` to sensitive fields (OTP, credit card)

## CSP Enforcement

- Set strict `Content-Security-Policy` headers
- Block inline scripts/styles
- Use nonces or hashes for required inline scripts

## Input Constraints

- Use proper `input` types (`email`, `tel`, `number`) for mobile keyboard optimization
- Set `maxlength`, `minlength`, `pattern` for form constraints
- Never rely on placeholder as a replacement for labels

## Clickjacking Prevention

- Use `sandbox` attribute on iframes embedding third-party content
- Consider `frame-ancestors 'none'` in CSP headers for pages that shouldn't be framed

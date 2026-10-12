---
name: JavaScript Security
description: Patterns for writing secure JavaScript — XSS prevention, CSP, input validation, credential handling, secure communication.
tags:
  - javascript
  - security
tier: core
---

# Security Best Practices

Patterns for writing secure JavaScript applications.

## XSS Prevention

- Never insert user input into `innerHTML` without sanitization
- Use `textContent` or framework-safe bindings for dynamic content
- Sanitize HTML if you must use `innerHTML` (DOMPurify or equivalent)

```javascript
// ✅ Safe
element.textContent = userInput;

// ❌ Dangerous
element.innerHTML = userInput;
```

## Content Security Policy (CSP)

- Set strict CSP headers to prevent inline script execution
- Use nonces or hashes for required inline scripts
- Block inline event handlers (`onclick`, `onload`)

## Input Validation & Sanitization

- Validate all inputs on both client and server
- Sanitize data before rendering or storing
- Use allowlists, not blocklists for validation

## Credential Handling

- Never store secrets in JS code
- Use environment variables (injected at build time)
- Prefer HttpOnly cookies for sessions

## Secure Communication

- Always use HTTPS in production
- Validate redirect URLs (prevent open redirects)
- Implement proper origin validation for CORS

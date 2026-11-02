---
name: DOM and JavaScript Hardening
description: Harden client-side code against XSS, prototype pollution, ReDoS, unsafe eval, and cross-origin messaging attacks.
tier: core
tags:
    - security
    - javascript
    - typescript
    - frontend
    - dom
---

# DOM and JavaScript Hardening

Client-side JavaScript runs in a hostile environment where any user-controlled string can become an XSS sink. Harden the DOM surface and language features to reduce the
attack surface.

## When To Use

- Writing or reviewing code that touches HTML sinks, cross-window messaging, object merges from external data, or user-supplied regex.
- Hardening the client bundle before a security audit or pen-test.

## Rules

- **Never use `eval()`, `new Function()`, or `setTimeout(string)`.** These execute arbitrary code and are primary XSS / injection vectors.
- **Prefer `textContent` and `createElement` over `innerHTML`.** If HTML from untrusted sources is unavoidable, sanitize with a maintained allowlist (e.g., DOMPurify)
  before assigning to `dangerouslySetInnerHTML` / `innerHTML`.
- **Prevent Prototype Pollution.** Do not merge untrusted objects with `Object.assign`, spread, or recursive merge libraries without schema validation; freeze critical
  prototypes (`Object.freeze(Object.prototype)`).
- **Avoid ReDoS (catastrophic backtracking).** Validate user-supplied regular expressions against a safe subset; use non-backtracking engines or time-boxed evaluation for
  user patterns.
- **Enforce Trusted Types.** Use CSP `require-trusted-types-for 'script'` with a strict default policy; never assign to `innerHTML`, `outerHTML`, `document.write`, or
  `<script src>` with a permissive default policy.
- **Secure `postMessage`.** The receiver verifies `event.origin` against an explicit allowlist, checks `event.source` when a partner is expected, and validates
  `event.data` against a schema. The sender passes an exact `targetOrigin`, never `"*"`, for sensitive data.
- **Prefer `MessageChannel` ports over broadcast messaging.** Narrow, two-way channels reduce the surface for cross-origin message interception.
- **Block inline event handlers.** No `onclick`, `onload`, or `javascript:` URLs in HTML attributes from user input.
- **Sanitize SVG before rendering.** User-uploaded SVGs can carry script injection; sanitize or convert to a safe subset before display.

## Examples

### Bad — XSS via innerHTML

```tsx
// NEVER DO THIS — user content executes as code
<div innerHTML={userComment} />
```

### Good — sanitized or text-only

```tsx
// Option A: text only (safest)
<div>{userComment}</div>;

// Option B: sanitized HTML when markup is required
import DOMPurify from 'dompurify';
<div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(userComment) }} />;
```

### Bad — postMessage with wildcard origin

```ts
// NEVER DO THIS — any origin can read the message
window.postMessage({ token: secret }, '*');
```

### Good — explicit origin + data validation

```ts
window.postMessage({ token: secret }, 'https://trusted.example.com');

// Receiver
window.addEventListener('message', (event) => {
    if (event.origin !== 'https://trusted.example.com') return;
    const schema = z.object({ token: z.string() });
    const parsed = schema.safeParse(event.data);
    if (!parsed.success) return;
    // proceed
});
```

### Bad — prototype pollution via merge

```js
// NEVER DO THIS — attacker can send `__proto__` to pollute Object.prototype
const merged = Object.assign({}, defaultConfig, userInput);
```

### Good — schema-validated merge

```js
const schema = z.object({ theme: z.enum(['light', 'dark']).optional() });
const parsed = schema.parse(userInput);
const merged = { ...defaultConfig, ...parsed };
Object.freeze(Object.prototype); // additional hardening
```

## Checkpoints

- [ ] No `eval`, `new Function`, or string-based `setTimeout` in the codebase.
- [ ] `innerHTML` / `dangerouslySetInnerHTML` only with sanitizer allowlist; otherwise `textContent`.
- [ ] Prototype pollution paths are blocked via schema validation or frozen prototypes.
- [ ] User-supplied regexes are validated or time-boxed (no ReDoS).
- [ ] Trusted Types CSP enforced with strict default policy.
- [ ] `postMessage` uses exact `targetOrigin` and validates `event.origin` / `event.data`.
- [ ] `MessageChannel` preferred over broadcast `postMessage` where possible.
- [ ] No inline event handlers or `javascript:` URLs from user input.
- [ ] User-uploaded SVGs are sanitized before rendering.

## Done-when

- Greps for `eval` / raw `innerHTML` / `postMessage(.*\*)` come back clean or sanitized at each site, the Trusted Types CSP reports no violations on main flows, and every
  checkpoint above passes for the touched code.

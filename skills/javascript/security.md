---
name: JavaScript Security
description: Writing secure JavaScript — XSS sinks and safe sinks, CSP, allowlist validation, credential handling, open-redirect and CORS pitfalls in client code.
tags:
    - javascript
    - security
tier: extended
---

# JavaScript Security

Client code runs in the user's browser with your origin's privileges. The
senior bar: treat every byte from outside the app as hostile at every sink,
keep secrets out of the bundle, and assume the network is hostile.

## When To Use

- Writing or reviewing code that renders dynamic content, handles tokens, or
  builds URLs from parameters.
- A security review touches client code, or a pen-test finding names the
  frontend.

## Method

1. **Know your sinks**: `innerHTML`, `outerHTML`, `insertAdjacentHTML`,
   `document.write`, `eval`, `new Function`, `setTimeout(string)`,
   `location = userValue`, jQuery `$()` with HTML. Anything reaching a sink
   unescaped is XSS. Prefer safe sinks — `textContent`, `setAttribute` on
   non-URL attrs, framework bindings that escape by default. When `innerHTML`
   is unavoidable (icon sets, markdown render), sanitize at the boundary with
   DOMPurify (or framework sanitizer) — not ad-hoc regex.

```javascript
// ✅ Safe
element.textContent = userInput;

// ❌ XSS sink — user input into HTML parser
element.innerHTML = userInput;
```

1. **CSP as a backstop, not an excuse**: strict `Content-Security-Policy`
   with no `unsafe-inline`/`unsafe-eval`; nonces or hashes for required inline
   scripts; `frame-ancestors` against framing. A CSP with `'unsafe-inline'`
   everywhere documents intent but stops nothing. Report violations while
   tightening (`report-uri`/`report-to`).
2. **Allowlist validation on both sides**: client validation is UX, never a
   security boundary — the server must revalidate everything. On the client,
   validate formats (email, UUID, enum values) with allowlists before using
   values in URLs, storage, or DOM; blocklists rot.
3. **Credentials out of the bundle**: anything in client code — env vars,
   constants, source maps — ships to every user. No secrets in JS. Tokens in
   HttpOnly+Secure+SameSite cookies where the architecture allows; in memory
   (not localStorage) when it does not. Watch for tokens in logs, error
   reports, and URLs (`skills/security/secure-session.md`).
4. **Navigation and fetch hygiene**: external links get
   `rel="noopener noreferrer"` (reverse tabnabbing); redirect targets from
   params validated against an allowlist (open redirect); cross-origin fetches
   need explicit `credentials` decisions; verify `Origin` server-side — CORS
   config in the browser is not enforcement.

## Checkpoints

- No user-controlled data reaches an HTML/JS sink unsanitized; sanitizer
  configs deny `<script>`, event handlers, `javascript:` URLs.
- CSP present without `unsafe-inline`/`unsafe-eval`; violations reported.
- No secrets/tokens in the bundle, storage or URLs; links to other origins
  carry `noopener`.
- Server revalidates what the client validates (confirmed, not assumed).

## Done-when

- Grep finds no raw sinks fed by external data, the console shows no CSP
  violations on the main flows, and the security review checklist
  (`skills/quality/security-review.md`) passes for the touched code.

---
name: HTML Security
description: Patterns for writing secure HTML — XSS prevention at the markup layer, form security, CSP compatibility, clickjacking, input constraints.
tags:
    - html
tier: extended
---

# HTML Security

Markup is an attack surface: every attribute that accepts a URL or parses HTML
can become a sink. The senior bar: no external data reaches an executable
context, and forms assume the client is hostile.

## When To Use

- Writing or reviewing templates/JSX that render dynamic content or forms.
- Security review names XSS, open redirect, clickjacking or form handling.

## Method

1. **XSS at the markup layer**: never interpolate user-generated content into
   `innerHTML` / `insertAdjacentHTML` / `document.write`; framework bindings
   (React, Vue templates) escape by default — do not defeat them with
   `dangerouslySetInnerHTML`/`v-html` unless sanitized at that exact spot
   (DOMPurify or equivalent, configured to strip scripts and handlers).
   Attribute contexts matter too: `href="javascript:..."`,
   `srcdoc`, and event-handler attributes (`onclick`) are executable —
   validate URL-typed values against scheme allowlists (`https:`/`mailto:`
   /relative).
2. **Safe external links**: `target="_blank"` without
   `rel="noopener noreferrer"` lets the opened page scripted-redirect the
   opener (reverse tabnabbing) and leaks the referrer. Make it a reflex on
   every external link.

```html
<!-- ✅ Safe external link -->
<a
    href="https://example.com"
    target="_blank"
    rel="noopener noreferrer"
>
    External site
</a>
```

1. **Forms are not a security boundary**: client-side validation improves UX
   only — the server revalidates everything, always. State-modifying
   submissions use `POST` (+ CSRF token where the backend requires it), never
   state changes via GET. `autocomplete="off"` (or better, correct autocomplete
   tokens) on sensitive fields like OTP; never trust hidden fields, disabled
   inputs or client-only checks as protection — all are editable in DevTools.
2. **CSP-compatible markup**: no inline `style=`/`script=` blocks or inline
   event handlers when a strict CSP is (or will be) enforced — they trip
   `unsafe-inline` requirements. Move behaviors to external scripts/listeners,
   styles to stylesheets or CSS-in-JS with nonces.
3. **Clickjacking and framing**: pages that must not be embedded get
   `frame-ancestors 'none'` (CSP) / `X-Frame-Options: DENY` server-side;
   third-party embeds use `<iframe sandbox>` with the minimal token set —
   `sandbox` without `allow-scripts` neutralizes scripted content.
4. **Constrain inputs in markup**: correct `type` (`email`, `tel`, `url`,
   `number`) for both mobile keyboards and native validation;
   `maxlength`/`minlength`/`pattern` for shape constraints; `required` where
   truly mandatory. Placeholders are not labels and are not instructions
   (`skills/html/accessibility.md`).

## Checkpoints

- No user data in HTML parsers or executable URL schemes; `dangerously*`
  wrappers sanitized at the call site.
- External links carry `noopener noreferrer`; forms POST + server-revalidated.
- Markup free of inline handlers/styles under strict CSP; framing policy set;
  iframes sandboxed.

## Done-when

- Grep/DOM inspection finds no unsanitized dynamic HTML or `javascript:` URL
  sinks, and a CSP report-only run shows no violations from the touched
  templates.

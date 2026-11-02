---
name: JSX Security
description: Writing secure JSX/TSX — sanitized dangerouslySetInnerHTML, URL validation for links and images, form and credential hygiene in React apps.
tier: extended
tags:
    - react
    - security
---

# JSX Security

JSX escapes by default — safety breaks exactly where you opt out of that
default. The senior bar: every HTML/URL escape hatch is sanitized or
validated at its call site, and nothing sensitive ships in the bundle.

## When To Use

- Rendering rich HTML (markdown, editor output), external URLs, user images.
- Reviewing components that touch tokens, env vars or form submission.

## Method

1. **`dangerouslySetInnerHTML` is the escape hatch**: JSX text/attributes are
   escaped automatically; this prop is the one raw-HTML path. It must
   sanitize at the exact call site — DOMPurify (or the project's sanitizer)
   with scripts/handlers/event attributes stripped. Sanitizing "somewhere
   upstream" is not a control: grep finds every `dangerouslySetInnerHTML` and
   each one needs its own sanitize. Typed as `string`, never `any`.

```tsx
// ✅ Sanitized at the call site
function SafeHtml({ content }: { content: string }) {
    return (
        <div
            dangerouslySetInnerHTML={{
                __html: DOMPurify.sanitize(content),
            }}
        />
    );
}

// ❌ Raw user content — stored XSS
function UnsafeHtml({ content }: { content: string }) {
    return <div dangerouslySetInnerHTML={{ __html: content }} />;
}
```

1. **URL-typed props validated by scheme**: `href`, `src`, `action`,
   `redirect` props fed by users/APIs get an allowlist check —
   `http:`/`https:` (plus relative) via `new URL(value, origin)`; reject
   `javascript:`, `data:` (except known-safe image data URIs), `vbaudio:`
   schemes. Render `null` (or a safe fallback) on rejection, do not
   "best-effort clean". External `target="_blank"` links carry
   `rel="noopener noreferrer"`.

```tsx
const safeHref = useMemo(() => {
    try {
        const url = new URL(href, window.location.origin);
        return ['http:', 'https:'].includes(url.protocol) ? url.toString() : null;
    } catch {
        return null;
    }
}, [href]);
```

1. **Forms: UX client-side, security server-side**: client validation guides
   the user; the server revalidates everything and enforces CSRF on
   state-modifying endpoints. Hidden/disabled fields are editable in
   DevTools — never the trust boundary.
2. **No secrets in the component tree**: API keys and service credentials
   never appear in JSX, props or context; `NEXT_PUBLIC_`-prefixed env vars
   are public by definition — audit what gets that prefix. Tokens live in
   HttpOnly cookies or memory, not component state persisted to storage.
3. **Image props validated too**: dynamic `src` goes through the same URL
   allowlist; `alt` always set (a11y + sanity); `loading="lazy"` +
   `decoding="async"` for offscreen images (perf, not security — but lazy
   reduces blind bulk-fetch of attacker-supplied URLs).

## Checkpoints

- Every `dangerouslySetInnerHTML` greppable and sanitized at its own site.
- URL props scheme-validated; external links `noopener noreferrer`.
- No `any`-typed content into HTML sinks; no secrets in bundle/props.
- Server-side validation confirmed for what the form validates client-side.

## Done-when

- Injecting `<img onerror>` / `javascript:` payloads through the data paths
  renders inert (escaped or stripped), and the security review checklist
  (`skills/quality/security-review.md`) passes for the touched components.

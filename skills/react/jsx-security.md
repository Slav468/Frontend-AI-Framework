---
name: JSX Security
description: Patterns for writing secure JSX/TSX components — XSS prevention, dangerouslySetInnerHTML sanitization, URL safety, form security, credential handling.
tags:
  - react
  - security
---

# JSX Security

Patterns for writing secure JSX/TSX components.

## XSS Prevention

- Never use `dangerouslySetInnerHTML` unless the content is sanitized (e.g., DOMPurify)
- Avoid `any` types for content passed to `dangerouslySetInnerHTML`

```tsx
// ✅ Good: sanitized content
import DOMPurify from 'dompurify';

function SafeHtml({ content }: { content: string }) {
    return (
        <div
            dangerouslySetInnerHTML={{
                __html: DOMPurify.sanitize(content),
            }}
        />
    );
}

// ❌ Avoid: raw user content
function UnsafeHtml({ content }: { content: string }) {
    return <div dangerouslySetInnerHTML={{ __html: content }} />;
}
```

## URL Safety

- Validate external URLs before rendering them as link addresses
- Use `rel="noopener noreferrer"` for all `target="_blank"` links

```tsx
// ✅ Good: external link with security attributes
function ExternalLink({
    href,
    children,
}: {
    href: string;
    children: ReactNode;
}) {
    const safeHref = useMemo(() => {
        try {
            const url = new URL(href);
            if (['http:', 'https:'].includes(url.protocol)) {
                return url.toString();
            }
        } catch {
            return null;
        }
        return null;
    }, [href]);

    if (!safeHref) return null;

    return (
        <a
            href={safeHref}
            target='_blank'
            rel='noopener noreferrer'
        >
            {children}
        </a>
    );
}
```

## Form Security

- Always validate form data before submission — client-side validation is for UX, not security
- Use CSRF tokens for forms that modify server state

## Credential and Secret Handling

- Never expose API keys, secrets, or credentials in JSX or component props
- Use environment variables (prefixed with `NEXT_PUBLIC_` only for truly public values)

## Injection Prevention

- Never interpolate raw user input into JSX expressions that accept HTML or URLs
- If using template literals for CSS-in-JS, ensure values are properly escaped
- Always pass properly typed props to prevent type coercion attacks

## Image Security

- Validate `src` URLs for dynamically rendered images
- Use `loading="lazy"` for offscreen images
- Use `decoding="async"` for images to improve loading performance

```tsx
// ✅ Good: lazy-loaded, decoded image
<img
    src={user.avatarUrl}
    alt={user.name}
    loading='lazy'
    decoding='async'
/>
```

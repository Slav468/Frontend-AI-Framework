---
name: Skill: Prepare a Next.js App for Deployment
description: Skill reference for: **Skill: Prepare a Next.js App for Deployment**.
---

# Skill: Prepare a Next.js App for Deployment

Skill reference for: **Skill: Prepare a Next.js App for Deployment**.

## When to Use

- Shipping a Next.js app to production (Vercel or another host).

## Steps

- Run a production build locally (`next build`) and fix any build-time errors/warnings before deploying.
- Verify environment variables are set in the target environment, split correctly between server-only and `NEXT_PUBLIC_` client-exposed ones.
- Check caching/revalidation settings are appropriate for production traffic, not development defaults.
- Confirm images/domains are allow-listed in `next.config` if using external image sources.

## Checklist Before Finishing

- Production build succeeds with no errors.
- No secrets accidentally exposed via `NEXT_PUBLIC_` prefix.

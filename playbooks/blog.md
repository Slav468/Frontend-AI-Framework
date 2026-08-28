---
name: Blog
type: playbook
version: 0.7.0
---

# Blog

## Purpose

Content publishing: articles, list, detail, RSS, SEO.

## Scenario specifics

- Content model: post (title, slug, body, excerpt, cover, tags, author, dates), drafts/published.
- SEO-first: metadata, JSON-LD Article, canonical, sitemap, open graph.
- List + detail routes; reading UX (typography, previous/next, related posts).
- Authoring path (CMS/admin) separate from the public read path; cache invalidation on publish.

## Common pitfalls

- Client-side rendering of articles (bad for SEO); slug collisions; missing sitemap updates.

## Process

Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/feature-development.md` for the step-level process. Apply the scenario specifics above at each step.

## Done-when

- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.

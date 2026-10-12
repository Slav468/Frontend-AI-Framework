---
name: Skill: Improve Lighthouse Score
description: Improve Lighthouse Score — hands-on reference with concrete steps, evidence-first checks and a finish checklist.
tier: core
---

# Skill: Improve Lighthouse Score

## When to Use

- Systematically improving a page's Lighthouse performance/accessibility/SEO scores.

## Steps

- Run Lighthouse first to get a baseline and identify the specific failing audits — don't optimize blind.
- Tackle Largest Contentful Paint (LCP) first if flagged: usually image optimization or reducing render-blocking resources.
- Tackle Cumulative Layout Shift (CLS) via explicit dimensions on images/embeds and avoiding late-injected content above existing content.
- Re-run Lighthouse after each fix to confirm measurable improvement before moving to the next audit.

## Checklist Before Finishing

- Each targeted audit shows a confirmed score improvement.

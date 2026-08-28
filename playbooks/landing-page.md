---
name: Landing Page
type: playbook
version: 0.7.0
---

# Landing Page

## Purpose

Conversions-driven marketing single page.

## Scenario specifics

- Sections: hero, proof/social, features, pricing/CTA, footer; one primary CTA per viewport.
- SEO/OG critical; LCP = hero image/text; fast above-the-fold render.
- Minimal client JS; interactivity small and purposeful (form, FAQ accordion).
- Copy is design (write genuinely, avoid generic patterns, see `ui/frontend-design`).

## Common pitfalls

- Heavy fonts/hero images hurting LCP; many CTAs diluting conversion.

## Process

Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/feature-development.md` for the step-level process. Apply the scenario specifics above at each step.

## Done-when

- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.

---
name: Social Content
description: Create, schedule, and optimize social media content across platforms (LinkedIn, Twitter/X, Instagram, TikTok, Facebook), including short-form video,
engagement strategies, and social listening.
tier: extended
tags:
  - social
  - content
  - marketing
category: social
allowed-tools: [browser-use, cline]
composes: [rules/design-tokens.yml]
requires: [rules/*/general.yml]
globs:
  - '**/*.{md,txt,ts,tsx,jsx,js}'
alwaysApply: false
anti-patterns:
  - "Do NOT make AI-tell content (broetry, 'it's not X, it's Y' reveals) — keep posts authentic."
  - 'Do NOT skip the 3-second hook rule for video — losing the scroll in the first frame means lost engagement.'
  - 'Do NOT post without a call-to-action — every piece of content should guide the viewer.'
  - 'Do NOT ignore engagement in the first hour — it signals the algorithm to push or suppress.'
examples:
  - label: 'LinkedIn carousel for B2B thought leadership'
    input: 'Create a LinkedIn carousel post about API security best practices for engineering leaders'
    output: '8-slide carousel: hook (cost of API breaches), 5 best practices with icons, closing CTA to full blog post with link in comments'
---

# Social Content

Whatever the platform — LinkedIn, Twitter/X, Instagram, TikTok, or Facebook — storytelling and connecting with your audience come first. Platform tactics and algorithm
mechanics amplify a good story; they never replace one. Keep this at the center of every recommendation.

## When To Use

- Creating or repurposing content for LinkedIn, Twitter/X, Instagram, TikTok, Facebook, or Telegram.
- Planning content calendars, scheduling, or batching content for publication.
- Short-form video creation (Reels, Shorts, TikTok videos).
- Social listening, engagement triage, or monitoring brand mentions.
- Reverse-engineering viral content from top creators in your niche.

## When NOT To Use

- Long-form content that feeds social — use `skills/seo/copywriting.md`.
- Content strategy (topic selection, pillars) — use `skills/seo/content.md`.

## Method

1. **Gather context** — determine goals (awareness, leads, traffic, community), target audience, brand voice/tone, and available resources.
2. **Consult the platform quick reference** — match platform to goal: LinkedIn for B2B/thought leadership, TikTok for brand awareness, X for real-time community,
   Instagram for visual brands, Facebook for communities.
3. **For short-form video**, apply the 3-second rule: **visual hook + verbal hook + text overlay** all hitting in the first second. Use Problem-Solution, List, or
   Tutorial structure.
4. **For text posts and carousels**, lead with value, use scannable formatting (short lines, one idea per slide), and close with a clear CTA.
5. **Reverse-engineer viral content** when stuck: find 10–20 high-engagement creators, collect 500+ posts, analyze hooks/formats/CTAs, codify a playbook, then layer your
   voice.
6. **Schedule and close the loop** — track post-level stats, pull them next session, and feed real engagement data back into the timing step instead of guessing.

### Platform specs

| Platform  | Best For                           | Frequency                 | Key Format          |
| --------- | ---------------------------------- | ------------------------- | ------------------- |
| LinkedIn  | B2B, thought leadership            | 3–5x/week                 | Carousel, story     |
| Twitter/X | Tech, real-time, community         | 3–10x/day                 | Thread, hot take    |
| Instagram | Visual brands, lifestyle           | 1–2 posts + Stories daily | Reel, carousel      |
| TikTok    | Brand awareness, younger audiences | 1–4x/day                  | Short-form video    |
| Facebook  | Communities, local businesses      | 1–2x/day                  | Group, native video |

### Short-form video structures

**Problem-Solution (15–30s):** Hook and agitate and solution and CTA.

**List (30–60s):** "X things that outcome" and items every 5–8s and CTA.

**Tutorial (30–60s):** Show result first and overview and steps and result plus CTA.

### Caption best practices

- **MAX 2 lines** on screen at once.
- **3–5 words per line**.
- Bold, sans-serif font with black outline.
- Match timing to speech exactly.
- Tools: CapCut (free), Descript, Captions.ai.

### Common mistakes

1. **Slow hooks** — do not build up to the point.
2. **No text overlay** — many watch without sound.
3. **Poor audio** — bad audio kills retention instantly.
4. **Too long** — if it can be shorter, make it shorter.
5. **No CTA** — tell viewers what to do.
6. **Ignoring comments** — engagement in the first hour matters.

## Checkpoints

- [ ] Goals defined (awareness, leads, traffic, community) and matched to platform.
- [ ] Brand voice and audience context captured.
- [ ] 3-second hook rule applied to all video content.
- [ ] Text overlay present for sound-off viewing.
- [ ] Caption formatting follows MAX 2 lines / 3–5 words per line.
- [ ] Call-to-action included in every post.
- [ ] Post published during peak engagement window.
- [ ] Comments and engagement responded to within 1 hour of posting.
- [ ] Post-level stats captured and fed back into timing/strategy.

## Done-when

- Social content is created matching platform best practices with hooks, captions, and CTAs that align with the stated goals.
- If video, the 3-second hook rule is satisfied with visual + verbal + text overlay convergence.
- A content calendar or scheduling plan is in place, with engagement-monitoring guidance documented.
- A social listening brief or competitor analysis is delivered when relevant.

## See also

- `skills/seo/content.md` — topic selection and content pillar planning.
- `skills/seo/copywriting.md` — long-form content that feeds social.
- `skills/marketing/analytics.md` — measuring social and content performance.

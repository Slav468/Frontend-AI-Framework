---
name: Social Content
description: Create, repurpose, schedule, and optimize social content across LinkedIn, X, Instagram, TikTok, and Facebook — content pillars, hook formulas, platform limits, a repurposing system from long-form content, and short-form video frameworks.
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
  - "Do NOT post AI-tell content (broetry, 'it's not X, it's Y' reveals) — audiences and algorithms both penalize the pattern."
  - "Do NOT bury the point past a slow hook — the first line of a post and the first second of a video decide whether anyone sees the rest."
  - "Do NOT post without a CTA or ignore comments in the first hour — early engagement signals the algorithm to push or suppress."
  - "Do NOT dump one piece everywhere identically — adapt format, length, and tone per platform; standalone captions that assume the source context fail."
examples:
  - label: 'LinkedIn carousel for B2B thought leadership'
    input: 'Create a LinkedIn carousel about API security best practices for engineering leaders'
    output: '8-slide document post: hook (cost of API breaches), 5 best practices one per slide with icons, closing CTA to the full blog post; link in comments; 3–5 hashtags at the end; published in the peak window with first-hour engagement blocked out.'
---

# Social Content

Whatever the platform, storytelling and connection come first — platform tactics
amplify a good story, they never replace one. Check
`context/product-marketing.md` for goals, audience, and brand voice before
drafting anything.

## When To Use

- Creating or repurposing content for LinkedIn, X, Instagram, TikTok, Facebook,
  or Threads.
- Building a content calendar, batching posts, or planning a posting schedule.
- Short-form video (Reels, Shorts, TikTok) scripting and hook writing.
- Social listening, engagement triage, or reverse-engineering top creators.

## When NOT To Use

- Long-form content that feeds social — use `skills/seo/copywriting.md`.
- Topic selection and content pillars for the blog — use `skills/seo/content.md`.
- Measuring performance across channels — use `skills/marketing/analytics.md`.
- Paid ad copy — that is a different discipline from organic posting.

## Method

1. **Gather context:** primary objective (awareness, leads, traffic, community),
   the action you want, audience and their active platforms, brand voice and
   topics to avoid, available time and whether video is feasible.
2. **Match platform to goal with the quick reference:**

   | Platform  | Best for                     | Frequency               | Key format        |
   | --------- | ---------------------------- | ----------------------- | ----------------- |
   | LinkedIn  | B2B, thought leadership      | 3–5x/week               | Carousel, story   |
   | X         | Tech, real-time, community   | 3–10x/day               | Thread, hot take  |
   | Instagram | Visual brands                | 1–2 posts + Stories daily| Reel, carousel   |
   | TikTok    | Brand awareness, younger     | 1–4x/day                | Short-form video  |
   | Facebook  | Communities, local business  | 1–2x/day                | Group, native video |

   Respect platform limits: Instagram and TikTok max 5 hashtags (TikTok since
   Aug 2025), YouTube 15 (more makes it ignore ALL hashtags), Threads one topic
   tag; LinkedIn 3,000 chars with ~210 visible before "more" — front-load the
   message; on LinkedIn put hashtags at the end.
3. **Build 3–5 content pillars** aligned to expertise and audience. Example mix
   for a founder: industry insights 30%, behind-the-scenes 25%, educational 25%,
   personal 15%, promotional 5%. Per pillar ask: what unique perspective do I
   have, what does my audience keep asking, what has performed before, what can
   I sustain, what serves the business.
4. **Open with a hook.** The first line determines whether anyone reads on:
   curiosity ("I was wrong about [common belief]"), story ("3 years ago I [past
   state]. Today, [current state]"), value ("How to [outcome] without [pain]"),
   contrarian ("Unpopular opinion: [bold statement]"). Pick the hook before
   writing the body.
5. **Repurpose instead of creating from scratch.** Extract 5–10 "content atoms"
   per pillar piece — quotable moment, complete story arc, tactical tip,
   contrarian take, data callout — and adapt each to platform format. From one
   podcast episode, aim for 3–5 clips (15–60s), 1–2 LinkedIn posts, 1 X thread,
   1 carousel, and 1 newsletter/blog segment. Every caption must stand alone.
6. **For short-form video, apply the 3-second rule:** visual hook + verbal hook +
   text overlay all landing in the first second. Structures:

   - Problem-Solution (15–30s): hook → agitate → solution → CTA.
   - List (30–60s): "X things that [outcome]" → one item every 5–8s → CTA.
   - Tutorial (30–60s): show the result first → overview → steps → result + CTA.

   Captions: max 2 lines on screen, 3–5 words per line, bold sans-serif with
   outline, key words highlighted, timing matched to speech. Captions lift watch
   time 25–40% — most social video is watched without sound. Platform nuances:
   TikTok rewards raw authenticity and trending sounds (15–60s), Reels rewards
   polish and saves/shares (15–30s), Shorts applies YouTube SEO (30–60s).
7. **Engage deliberately.** Daily 30-minute routine: reply to all comments on
   your posts (5 min), comment with added insight on 5–10 target-account posts
   (15 min), repost with your own angle (5 min), 2–3 DMs to new connections
   (5 min). Identify 20–50 accounts in your space and engage consistently —
   collaborations follow relationships.
8. **Schedule and close the loop.** Schedule core content (threads, carousels,
   evergreen) 1–2 weeks ahead with gaps for real-time posts; post live for news
   reactions. Weekly review: top 3 posts (why they worked), bottom 3 (what to
   learn), follower and engagement-rate trends, best posting times from data.
   If reach declines: drop external links from post bodies, test video, engage
   more in comments.
9. **When stuck, reverse-engineer:** collect 500+ posts from 10–20
   high-engagement creators in your niche, extract the hooks/formats/CTA
   patterns, codify a playbook, then apply it through your own voice.

## Checkpoints

- [ ] Goals, audience, and brand voice confirmed (context doc or interview).
- [ ] Platform chosen by goal; frequency and format matched to the reference table.
- [ ] Platform limits respected (hashtags, visible-before-truncation lengths).
- [ ] Hook present in the first line / first second of every post.
- [ ] Content derived from pillars, not ad-hoc topics.
- [ ] Repurposed posts have standalone captions with context.
- [ ] Video satisfies the 3-second rule with text overlay for sound-off viewing.
- [ ] CTA included in every post; first-hour engagement planned.
- [ ] Post-level stats captured and fed back into timing and format choices.

## Done-when

- Content is created (or repurposed) per platform with hooks, limits, and CTAs
  aligned to the stated goal.
- A calendar exists with 1–2 weeks of scheduled core content and batching fit
  into 2–3 hours weekly.
- A weekly review loop runs on real engagement data, adjusting hooks, timing,
  and format mix.

## See also

- `skills/seo/content.md` — topic and pillar planning for long-form.
- `skills/seo/copywriting.md` — long-form source content to repurpose.
- `skills/marketing/analytics.md` — cross-channel measurement.
- `skills/marketing/launch.md` — coordinating social with product launches.
- `skills/marketing/marketing-psychology.md` — what drives shares and engagement.

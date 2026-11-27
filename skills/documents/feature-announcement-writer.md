---
name: Feature Announcement Writer
description: Generate a multi-format announcement pack from a single feature description — changelog entry, email, in-app push and social post in one pass, each adapted to its channel. For PMs and content marketers distributing one feature across channels without rewriting it four times.
tier: extended
tags:
  - writing
  - announcements
  - product-launch
  - communication
category: documents
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/general.yml]
globs:
  - '**/*.{md,txt,ts,tsx,jsx,js,json}'
alwaysApply: false
anti-patterns:
  - "Do NOT open emails with 'We're excited to announce' or 'Newsletter' — subject lines are benefit-first and specific."
  - "Do NOT blow the push-notification budget — 1-2 sentences, maximum 160 characters, verb-first."
  - "Do NOT turn a multi-feature sprint summary into a single-feature announcement — route it to release-notes-generator instead."
  - "Do NOT leak jargon, commit hashes or dev abbreviations into user-facing copy."
examples:
  - label: 'Single feature, four channels'
    input: 'A two-paragraph description of a new PDF export, audience unspecified'
    output: 'One document with four copy-ready sections — changelog one-liner, 150-250 word benefit-first email, ≤160-char push, 3-5 sentence social post with hook and CTA — plus a stated default that the audience is users.'
  - label: 'Sparse description'
    input: 'One vague sentence about "sharing improvements"'
    output: 'One clarifying question about the main user benefit, then the full four-format pack built from the answer.'
---

# Feature Announcement Writer

## Purpose

Take one feature description and produce the whole announcement pack in a
single pass. Each channel has its own constraints — a changelog line, an
email that survives the preview pane, a push under 160 characters, a social
post that does not read like a press release — and rewriting by hand is where
channels drift out of sync.

## When To Use

- One feature is launching (GA, beta or soft launch) and needs a
  changelog entry, email, in-app push and social post.
- A beta feature needs announcing to users or customers.
- The user asks for a feature announcement or an announcement pack.

## When NOT To Use

- A sprint or release with multiple features — use
  `skills/documents/release-notes-generator.md`.
- The changelog needs to be derived from a document diff rather than a
  feature description — use `skills/documents/changelog-narrator.md`.
- Full launch strategy and sequencing — use `skills/marketing/launch.md`.

## Method

1. **Validate input.** A feature description (inline text or `.md`) is
   required; fewer than three meaningful sentences earns one clarifying
   question about the main user benefit, then proceed. `.docx`/`.pdf` input:
   ask for a text export. Five or more distinct feature bullets or explicit
   sprint framing: flag and route to `skills/documents/release-notes-generator.md`.
2. **Extract context.** Product name, feature name, target audience
   (users / customers / internal / developers), launch type (GA / beta /
   soft launch). Ask for missing items in one consolidated question — never
   several round trips. Apply defaults silently and state them in the output
   header: audience `users`, launch `GA`. An entirely technical description
   gets developer-facing copy with a note that "user-facing" switches it.
3. **Identify the value proposition.** The core thing the user can now do
   that they could not before, plus 2-3 supporting benefits, plus the tone
   signal (exciting launch vs. incremental improvement vs. critical fix).
4. **Generate all four formats in one response:**
   - **Changelog entry** — markdown one-liner `- [Feature name]: [user
     benefit]`, plain language, `[Beta]` prefix when applicable.
   - **Email** — benefit-first specific subject line; opening sentence leads
     with the benefit ("Starting today, you can…"); body explains the feature
     and who gets it; one CTA close. 150-250 words.
   - **In-app / push** — verb-first + specific benefit + optional CTA, 1-2
     sentences, hard ceiling of 160 characters; trim to the single most
     impactful sentence when needed.
   - **Social post** — 3-5 sentences, hook first, feature named with 1-2
     benefits, ends with one CTA or question. Conversational, not a press
     release; no emojis unless requested.
5. **Offer, don't auto-generate, extras.** After the four formats, one line
   offering a blog intro paragraph or an additional channel (Slack, press
   release) — generated only on request.

## Checkpoints

- [ ] Feature description present and long enough to carry a value
      proposition
- [ ] Product name, feature name, audience and launch type extracted or
      defaulted-and-stated
- [ ] Multi-feature input detected and routed to the right skill
- [ ] All four formats produced in one response
- [ ] Push notification within 160 characters
- [ ] Subject line specific and benefit-first; banned openers absent

## Done-when

- Four copy-ready sections exist, each matched to its channel's constraints
- The same value proposition reads through every format
- Defaults and audience are stated in the output header
- Extras were offered once and left on request

## See also

- `skills/documents/release-notes-generator.md` — multi-feature releases.
- `skills/marketing/launch.md` — launch planning around the announcement.
- `skills/social/social.md` — channel norms for the social post.
- `skills/marketing/copywriting.md` — deeper copy work beyond announcements.

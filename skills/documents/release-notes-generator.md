---
name: Release Notes Generator
description: Transform a plain-language sprint summary or product update file into user-facing release notes for four channels — changelog entry, email, in-app push and social post. Filters out internal/technical changes automatically, no git or CLI required.
tier: extended
tags:
  - writing
  - release-notes
  - changelog
  - communication
category: documents
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/general.yml]
globs:
  - '**/*.{md,txt,ts,tsx,jsx,js,json}'
alwaysApply: false
anti-patterns:
  - "Do NOT silently drop internal/technical items — list them under an Internal Changes note so the team knows what stayed out."
  - "Do NOT write release notes from commit history — the input is a plain-language summary file; this skill needs no git."
  - "Do NOT print empty sections — a release with no fixes omits the Fixed section entirely."
  - "Do NOT keep a flat reassurance-free tone on hotfixes — a patch release opens with what was resolved, not with new features."
examples:
  - label: 'Sprint summary to four formats'
    input: 'A .md file with Sprint 23 results, mixing user-facing features with CI/CD and dependency chores'
    output: 'Changelog entry grouped as New/Improved/Fixed, a benefit-first email naming the top improvements, a ≤160-char push, a conversational social post — plus an Internal Changes list of the excluded technical items.'
  - label: 'All-internal sprint'
    input: 'A file containing only refactors and infrastructure work'
    output: 'Generation stops with a question: write internal-team notes instead, or provide user-facing changes to include.'
---

# Release Notes Generator

## Purpose

Turn the way a team already writes sprint results — a plain text or markdown
summary — into polished release notes for every communication channel, without
git, CLI or developer tooling. The value is the filtering: user-visible changes
get promoted, internal work gets accounted for but kept out of user-facing
copy.

## When To Use

- A sprint summary or product update file needs distributing to users across
  changelog, email, push and social.
- Non-technical PMs or team leads need release notes from their own notes.
- The user says: generate release notes, turn sprint results into release
  notes.

## When NOT To Use

- Announcing one feature rather than a release — use
  `skills/documents/feature-announcement-writer.md`.
- Explaining what changed between two versions of a document — use
  `skills/documents/changelog-narrator.md`.
- Writing the changelog entry for this framework repo itself — follow the
  repo's CHANGELOG conventions instead.

## Method

1. **Read the input file.** One `.md` or `.txt` file with sprint results or
   product updates. Missing or under three meaningful lines: stop and say
   what is needed. `.docx`/`.pdf`: ask for a text export.
2. **Extract context.** Product name, version or sprint number, date,
   audience type from the first lines; anything missing is asked in one
   consolidated question. Audience defaults to `users`.
3. **Filter for user-facing content.** Classify every item:
   - **New** — user-visible features and capabilities.
   - **Improved** — enhancements, noticeable performance, UI/UX changes.
   - **Fixed** — bug fixes that affected users.
   - **Exclude** — refactors, tech debt, infrastructure, tooling, CI/CD,
     migrations, invisible dependency upgrades.
   Excluded items are collected for an Internal Changes note, never dropped
   silently. If everything is internal: stop and ask whether to write
   internal-team notes instead.
4. **Generate the four formats:**
   - **Changelog entry** — `## [version] — YYYY-MM-DD` grouped under
     `### New`, `### Improved`, `### Fixed` (omit empty groups); every item a
     plain-language one-liner of the user benefit.
   - **Email** — specific benefit-first subject ("Sprint 23 updates: new
     report filters, faster exports"), opening sentence leads with the
     biggest benefit, top improvements highlighted, remaining changes brief,
     short CTA close.
   - **In-app / push** — 1-2 sentences, maximum 160 characters, verb-first;
     pick the single most impactful update when the limit is tight.
   - **Social post** — 3-5 sentences, hook first, 2-3 highlights by name,
     ends with a CTA or question; conversational, no emojis unless requested.
5. **Adjust for release shape.** Hotfix signals (`hotfix`, `patch`, urgent
   fix) in the filename or first lines switch to reassurance-first tone —
   "We've resolved [issue]" before anything else. A major release earns an
   offer of a blog intro draft. Single-item releases still get all four
   formats, scaled down. List excluded items under Internal Changes at the
   end; omit the section when empty.

## Checkpoints

- [ ] Input file read and context (product, version, date, audience)
      extracted or asked once
- [ ] Every item classified New / Improved / Fixed / excluded
- [ ] No empty sections printed
- [ ] Changelog entry valid markdown in CHANGELOG.md style
- [ ] Push notification within 160 characters
- [ ] Hotfix tone applied when detected; Internal Changes list present or
      omitted because empty

## Done-when

- Four channel-ready formats exist from one input file
- Nothing user-facing was lost and nothing internal leaked into user copy
- Excluded work is visible in the Internal Changes note (or genuinely absent)
- Tone matches the release shape (feature, hotfix, major)

## See also

- `skills/documents/feature-announcement-writer.md` — single-feature packs.
- `skills/documents/changelog-narrator.md` — diffing document versions.
- `skills/marketing/launch.md` — the launch plan around the release.
- `skills/social/social.md` — norms for the social channel.

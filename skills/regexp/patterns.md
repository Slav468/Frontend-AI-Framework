---
name: Regexp Patterns
description: Practical regex for frontend tasks — validation and extraction patterns, flags, groups, and the decision of when regex is the wrong tool.
tier: core
tags:
  - regexp
  - javascript
  - forms
---

# Regexp Patterns

Regex is for pattern matching on flat text: validation, extraction,
tokenization. The skill is knowing the catalog, the flags, and the boundary
where a parser beats a regex.

## When To Use

- Form validation (email, phone, password policy, dates), extracting
  structured tokens from text (hashtags, URLs, ids), log/format parsing,
  search highlighting. Not for: nested structures (HTML/JSON — use a parser),
  locale-aware text processing (use `Intl`).

## The catalog that matters

- **Validation patterns** are anchored: `^…$` (or `String.prototype.match`
  with full-match intent). Email: pragmatic RFC-lite
  `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` — strict RFC 5322 regexes are unmaintainable;
  real validation is a confirmation email. Phone: normalize first, then
  digit-count/prefix check per locale — full E.164 in one regex is a trap.
  Password policy: use multiple positive lookaheads per rule
  (`(?=.*[a-z])(?=.*\d)…`) instead of one inscrutable line.
- **Extraction**: named groups `(?<year>\d{4})` over positional — readable
  call sites (`match.groups.year`). Global extraction loops with `g` +
  `matchAll` (requires `g`), never a `while(exec)` without the `g` flag —
  that is an infinite loop.
- **Flags**: `g` global, `i` case-insensitive, `m` multiline anchors, `s`
  dotall, `u` unicode (surrogate-pair-correct, always on for user text),
  `y` sticky (tokenizer-style scanning), `d` indices. `u` without
  `u`-aware char classes silently misbehaves on emoji/CJK — treat `u` as
  default for user-facing text.
- **Dates/numbers**: prefer `Intl.DateTimeFormat` parsing or a date lib over
  regex for anything beyond `DD/MM/YYYY` shape checks.
- **Unicode**: `\p{L}`/`\p{N}` property classes (with `u`) for letters/
  digits in any script; `[a-zA-Z]` silently excludes the world.

## Rules

- Literal regexes (`/…/`) over `new RegExp(string)` unless the pattern is
  assembled — and assembled patterns escape user input
  (`skills/regexp/safety`).
- A regex longer than ~80 chars or with nested quantifiers gets a comment
  block-by-block or is split into a sequence of smaller checks.
- Validation UX pairs the regex with normalization (trim, case, whitespace
  classes `\s` including NBSP) — reject-less validation fails users
  (`skills/forms/validation`).
- Non-regex alternatives win when: value sets are enumerable (`split`/`Set`),
  structure is nested, or the check is equality — regex is not a string
  utility belt.

## Checkpoints

- Every validation regex anchored; every extraction regex uses named groups
  and the right flags (`g`/`u`).
- User text patterns carry `u`; locale-sensitive fields (phone, names) don't
  hardcode ASCII assumptions.
- No `while(exec)` loops without `g`; no regex parsing of nested formats.

## Done-when

- Patterns match the catalog conventions (anchored, named, flagged), pass
  tests against accepted *and* rejected samples, and the cases where regex is
  the wrong tool use the right tool instead.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.

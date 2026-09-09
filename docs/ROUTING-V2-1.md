# FAIF v2.1 routing improvements

FAIF v2.1 keeps the v2 router additive and adds four context-efficiency mechanisms.

## Skill groups

React, UI and SCSS skills are grouped by task intent (`create`, `optimize`,
`debug`, `review`, `refactor`, `figma`, `theme`, `responsive`, etc.). The router
uses the active group to rank relevant skills without multiplying the number of
top-level trigger files.

## Tier-aware loading

Skills marked `tier: core` are preferred for matching tasks. Skills without an
explicit tier are treated as `extended` for backward compatibility. Extended
skills are capped per trigger and receive priority when the task is explicitly
specific or complex. This preserves the existing `core`/`extended` vocabulary
used by Cline exports while making it useful to routing.

## Budget monitoring

Trigger coverage now reports:

- below 80%: normal;
- 80–99%: `WARN`;
- 100%+: `OVER` and CI failure.

Warnings do not fail validation; over-budget triggers do.

## Cross-layer deduplication

`npm run layer:audit` performs an informational semantic similarity scan across
workflow/playbook/command/checklist and rule/standard/skill boundaries. It does
not delete or merge content automatically.

## Documentation synchronization

`npm run validate` now checks that `USAGE.md` and `USAGE.en.md` have the same
heading hierarchy. Translated heading text may differ; heading levels and order
must remain aligned.

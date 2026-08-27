# Code Quality Rules

Baseline quality bar for any code produced or touched.

## Readability

- Functions should do one thing; if you need 'and' to describe it, split it.
- Keep functions short enough to see on one screen; extract when they grow past ~40-50 lines.
- Avoid deep nesting — prefer early returns/guard clauses over nested if/else pyramids.

## Correctness

- Handle errors explicitly; never swallow exceptions silently.
- Validate external input (API responses, form data, URL params) before trusting it.
- Cover null/undefined/empty-array cases explicitly rather than assuming happy path.

## Maintainability

- No magic numbers or strings — name them as constants.
- Remove dead code and commented-out blocks instead of leaving them 'just in case'.
- Keep dependencies between modules explicit (imports), never rely on global mutable state.

## Testing

- New logic that has a bug risk (calculations, parsing, conditionals) should get a test.
- Don't reduce test coverage to make a change land faster.

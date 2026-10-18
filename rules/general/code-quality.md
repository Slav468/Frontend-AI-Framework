# Code Quality Rules

Baseline quality bar for any code produced or touched.

## Readability

- Functions should do one thing; if you need 'and' to describe it, split it.
- Keep functions short — extract when they grow past ~20 lines; if you need 'and' to describe it, split it.
- Avoid deep nesting — prefer early returns/guard clauses over nested if/else pyramids.
- One level of abstraction per function: don't mix orchestration/business flow with primitive manipulation (string surgery, index math) in the same body.
- Function arguments: 0–2 is ideal, 3 needs a stated justification, 4+ means the parameters want a config/options object instead.

## Correctness

- Handle errors explicitly; never swallow exceptions silently.
- Report failure through a structured mechanism — typed exception or a result/union
  type — not ad-hoc sentinel return codes (`-1`, `false`, `undefined`) each caller
  must remember to check.
- Validate external input (API responses, form data, URL params) before trusting it.
- Cover null/undefined/empty-array cases explicitly rather than assuming happy path.
- Declare side effects: a function must not secretly mutate module-level or shared
  state — hidden mutation is temporal coupling, and it makes call order part of the
  contract.

## Maintainability

- No magic numbers or strings — name them as constants.
- Remove dead code and commented-out blocks instead of leaving them 'just in case'.
- Keep dependencies between modules explicit (imports), never rely on global mutable state.
- Prefer an empty collection, an explicit absent-value type (`Optional`/union) or a
  Null Object over a bare `null` that forces every caller into a null check.
- Don't pass `null` as an argument to mean 'nothing' — an omitted parameter with a
  default, or a separate call shape, says it without pushing null checks inside the
  callee.

## Testing

- New logic that has a bug risk (calculations, parsing, conditionals) should get a test.
- Don't reduce test coverage to make a change land faster.

---
name: Regexp Safety
description: Regex safety and performance — catastrophic backtracking (ReDoS), input escaping for dynamic patterns, testing and debugging discipline.
tier: core
tags:
  - regexp
  - security
---

# Regexp Safety

Two regex failure classes hurt in production: catastrophic backtracking
(catastrophic backtracking freezes the page — a ReDoS) and injection into
dynamically built patterns. Both are design-time mistakes.

## When To Use

- Any regex that touches user input, runs on large texts, or is assembled
  from variables — review and write-time checks.

## Backtracking (ReDoS)

- The killer shape: nested quantifiers with overlap —
  `(a+)+`, `(a|a)*`, `(\w+\s?)*$`. A near-match input makes the engine retry
  exponentially: a 40-char string can freeze the tab.
- Defense layers:
  1. **Don't write ambiguous nesting** — flatten `(a+)+` → `a+`; make
     alternatives non-overlapping.
  2. **Bound the input** before matching (length caps on user text).
  3. Modern engines: V8's regexp engine linearizes many hot cases, but
     Safari/Firefox and edge cases still hang — do not rely on engine
     rescue.
  4. Time-box critical paths: run untrusted-text matching inside a worker
     with terminate-on-timeout when the text size is unbounded
     (`skills/javascript/web-workers`).
- Audit rule: every `+`/`*` inside a group that itself has a quantifier needs
  a written justification.

## Dynamic patterns (injection)

- User input into `new RegExp(input)` executes pattern syntax — `(` alone
  throws; `.*` scans the haystack. Escape metacharacters
  (`str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')`) for "search this literal
  string" use cases.
- Prefer string methods (`indexOf`, `includes`) when no pattern semantics are
  needed — they are faster and immune.
- Patterns built at runtime are frozen constants where possible; the assembled
  part is the *content*, never the *structure*.

## Testing and debugging

- Test both sides: accepted samples **and** malicious/degenerate ones
  (long repeats, near-misses, empty strings, emoji with `u`).
- `RegExp.prototype.test` with `g` flag is stateful (`lastIndex`) — reuse of a
  `g`-flagged regex across `test` calls is a classic intermittent bug; keep
  `g` off for `test`.
- Debug in a visualizer (regex101-style) with the real failing input; note
  engine differences (lookbehind support is fine in modern engines but check
  the browser matrix).

## Rules

- No unbounded user text goes into an unanchored, nested-quantifier regex
  without a length cap.
- No raw user input reaches `new RegExp` unescaped; `g`-flagged regexes are
  not reused for `test`.
- Security review of regexes focuses on: nested quantifiers, dynamic
  assembly, and where the match runs (main thread vs worker).

## Checkpoints

- Nested-quantifier patterns justified or flattened; inputs length-capped.
- Dynamic patterns escaped; literal-first policy followed.
- Test suite includes adversarial inputs and a timeout guard where risk
  remains.

## Done-when

- No regex in the codebase can hang a tab on adversarial input (audited or
  sandboxed), dynamic assembly is escaped, and behavior is pinned by tests
  with both happy and hostile samples.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.

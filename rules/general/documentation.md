# Documentation Rules

Write just enough documentation to make the code usable by someone else — not more.

## Code Comments

- Comment the 'why', not the 'what' — the code already shows what it does.
- Document non-obvious business rules, workarounds, and gotchas at the point they occur.
- Delete comments that no longer match the code instead of leaving them stale.

## Function/Component Docs

- Public functions and exported components get a short doc comment describing purpose, params, and return value.
- Skip docs for trivial, self-explanatory functions.

## READMEs

- Every new package/feature folder that isn't obvious from context gets a short README: purpose, how to run, key decisions.
- Keep setup instructions in one place (root README) instead of duplicating across folders.

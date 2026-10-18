# Documentation Rules

Write just enough documentation to make the code usable by someone else — not more.

## Code Comments

- Comment the 'why', not the 'what' — the code already shows what it does.
- Document non-obvious business rules, workarounds, and gotchas at the point they occur.
- Worth commenting: the intent behind a non-obvious decision, a tricky pattern
  explained once (regex, bit math, protocol quirk), and a warning naming the
  consequence if this code is changed carelessly.
- Not worth commenting: restating what the code already says, journal/changelog
  notes ('added 2019', 'refactored by X') — Git history owns that — divider banners
  and other noise.
- Delete comments that no longer match the code instead of leaving them stale.

## Function/Component Docs

- Public functions and exported components get a short doc comment describing purpose, params, and return value.
- Skip docs for trivial, self-explanatory functions.

## READMEs

- Every new package/feature folder that isn't obvious from context gets a short README: purpose, how to run, key decisions.
- Keep setup instructions in one place (root README) instead of duplicating across folders.

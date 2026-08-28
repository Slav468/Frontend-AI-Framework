# Checklist: Before Commit

Run through before committing a change (`checklists/before-coding.md` assumed
done).

## Code

- [ ] Build/compile passes; typecheck passes under strict mode.
- [ ] Linter and formatter pass with no new suppressions
      (`eslint-disable`, `@ts-ignore`) added without justification.
- [ ] No leftover debug output: `console.log`, commented-out code, dead
      flags, debugger statements.
- [ ] No new `any`/casts added without inline justification.
- [ ] Naming and placement match existing conventions (would a teammate
      find this file where they'd look for it?).

## Tests & verification

- [ ] New/changed logic has tests that would fail without it.
- [ ] Full local suite passes (`npm test`), not just the touched files.
- [ ] The changed behavior was actually exercised in the running app —
      not inferred from tests alone.

## Hygiene

- [ ] Diff reviewed by you: no unrelated changes sneaked in, no secrets
      (keys, tokens, internal URLs), no generated files committed by accident.
- [ ] Deliberate shortcuts registered as debt (issue or
      `context/decisions.md`) — silent debt is how ledgers rot.
- [ ] Commit message follows Conventional Commits and says WHY, not just
      what (`rules/general/git.md`).

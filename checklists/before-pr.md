# Checklist: Before Opening a PR

Run through before proposing a change for review.

## Change quality

- [ ] Scoped to one logical change; anything else split into its own PR.
- [ ] Self-review of the diff done line by line
      (`skills/quality/code-review`) — you found something, didn't you?
- [ ] Public API changes (props, exports, types) enumerated in the
      description with consumers updated.
- [ ] No secrets, tokens, internal endpoints, or debug code in the diff.

## Verification

- [ ] Full test suite green locally, plus lint/typecheck/build.
- [ ] The feature/fix verified in the running app, including error and
      empty states.
- [ ] For UI changes: checked at mobile width and with long/absent content.
- [ ] For Next.js changes: verified against the production build, not dev
      (caching and server/client bugs hide in dev).

## Description & process

- [ ] PR description: what changed, why, how it was verified, screenshots
      for UI changes.
- [ ] Known limitations/assumptions stated; follow-up tasks linked.
- [ ] Reviewers chosen deliberately (domain owner for touched modules).
- [ ] Rollback story exists: the PR reverts cleanly on its own.

# /triage-feedback

Process incoming feedback in `feedback/inbox/`. This is the **second** half of the cycle: `/report-gap` creates a record, `/triage-feedback` makes a decision on it.

The inbox is filled by hosts and grows on its own. Without review it turns into a dump and stops being a signal.

## Behavior

1. Take the review queue — it's already sorted by descending severity, within severity older first:

   ```bash
   node scripts/feedback-command.js triage --inbox
   ```

2. For each record, check **reproducibility**. A record without verification is an opinion, not a finding. Not reproducible — this is not a bug, it's a matter of taste: `rejected`.

3. Look for duplicates **before** starting work. `triage` matches the queue against the archive: on matching `component` and `problem` text it prints `already recorded as <id> [<status>]`, and on partial match — `possibly related`. Exact match is a duplicate, no dispute needed; partial match — reason to look with your own eyes. Found a duplicate — `duplicate` with a link to the original id.

4. Choose exactly one outcome:

   | Status     | When                                                                  |
   | ---------- | ----------------------------------------------------------------------|
   | `resolved` | finding is valid **and** the fix was made in this same pass           |
   | `deferred` | valid, but not in this pass — accepted for later work                 |
   | `duplicate`| matches an existing record; state its id                              |
   | `rejected` | not reproducible, or a deliberate project decision, not a gap         |

   ```bash
   node scripts/feedback-command.js resolve <id> --inbox --status=resolved \
     --note="added fallback requirement to var()" \
     --file=standards/ui/ui.md

   # a duplicate must name the original
   node scripts/feedback-command.js resolve <id> --inbox --status=duplicate \
     --note="same gap" --duplicate-of=<primary-id>
   ```

   `--file` is written to `resolvedBy.files` — a machine-readable link "gap closed by editing this file", which is why the archive exists. If the file is mentioned in `--note`, the link is built automatically, but explicit `--file` is more reliable.

5. A closed record **moves** from `feedback/inbox/` to `feedback/archive/` — the queue remains only `open`. The record is not deleted: the archive is in git, and it does not let a closed finding come back as new.

6. **Closing is the last step, not the first.** Do not set `resolved` before the change is actually made: status without a fact of editing makes the queue meaningless. For `rejected`, `duplicate`, and `deferred` `--note` is mandatory — the command refuses without it, because a silent decision is no different from a forgotten record.

7. The change on which the finding is based must be **verifiable**: a rule or code change plus a test that failed before it. A finding without a verifiable artifact is an opinion.

## Resources

- Queue: `feedback/inbox/` (flat, one JSON per record, in git) — only `open`
- Archive: `feedback/archive/` — closed records, in git, deduplication source
- Scripts: `scripts/feedback-command.js` (`triage --inbox`, `resolve <id> --inbox`, `list`, `export`), `scripts/feedback-store.js` (`listInbox`, `archiveOf`, `findSimilar`, `resolveEntry`, `TERMINAL_STATUSES`)
- Record creation: `/report-gap`
- Policy: `policies/behavior/verification-before-completion.md`
- Statuses: `open` → `resolved` | `rejected` | `duplicate` | `deferred`; on closing, `resolution`, `resolvedAt`, and `resolvedBy` (`files`, `duplicateOf`) are written

## Done-when

- [ ] Queue processed: `triage --inbox` shows `open: 0` or a justified remainder
- [ ] For each closed record, status **and** `--note` are set
- [ ] For each `resolved`, the changed file (`--file`) is indicated, not just prose in `--note`
- [ ] Duplicates marked `duplicate` with a link to the primary record (`--duplicate-of`)
- [ ] Each `resolved` is backed by a repository change, not just a note
- [ ] No records silently moved to terminal status without a trace

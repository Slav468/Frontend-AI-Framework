# /report-gap

Record a gap in the framework: a case where no skill/rule/workflow covered the task. This command is for **honest** self-analysis — not for complaining about the project, but for improving the knowledge base.

Target log depends on environment:

- **in an installed host** (designed case): record goes to local feedback-store `.faif/feedback/<type>/` and is later exported to the framework;
- **in FAIF repo**: classic log `docs/gaps.md`.

## Behavior

1. Ask yourself: was the task completed **without** a suitable skill/rule/workflow? If yes — record the gap:

   ```bash
   npm run report-gap
   ```

   Non-interactive (in host or FAIF repo):

   ```bash
   report-gap --add "<task>" "<what was missing>" "<context>" "<expectation>"
   ```

   Additional host-mode flags: `--type=gap|lesson|incident`, `--component=..`, `--severity=low|medium|high|critical`, `--impact=..`, `--source=..`.

2. Record fields (host-store JSON schema): **id** (`GAP-YYYYMMDD-NNN`), **createdAt**, **source**, **project**, **type**, **severity**, **component**, **problem** (the task), **evidence** (what was missing + context), **impact**, **proposedResolution** (expectation), **status**.

3. If the gap is already recorded — don't create duplicates: find it via `report-gap --list` and close it with `report-gap --resolve <id>`.

4. Periodically review local records: `report-gap --list`. Open records are candidates for new skills/triggers.

5. Export to the framework (human-in-the-loop: the framework does not change automatically):

   ```bash
   faif feedback export
   # or: node <adapter>/runtime/scripts/feedback-command.js export
   ```

   Export is idempotent by id. Target (`feedback/inbox/`) is taken from `FAIF_HOME` or `.faif/config/feedback.json` (written by installer). Without a configured target — status `DEFERRED`, records stay locally, re-export possible later.

## Resources

- Host store: `.faif/feedback/{gaps,lessons,incidents}/` (one JSON record per file)
- Framework inbox: `feedback/inbox/` → human review → improvement
- Inbox processing: `/triage-feedback`
- Scripts: `scripts/report-gap.js` (`--add`, `--list`, `--resolve`), `scripts/feedback-store.js`, `scripts/feedback-command.js` (`list`, `triage`, `resolve`, `export`)
- Modes: in FAIF repo `--add/--list/--resolve` write to `docs/gaps.md` (previous behavior)
- Policy: `policies/behavior/verification-before-completion.md`

## Done-when

- [ ] Gap created: host — JSON in `.faif/feedback/gaps/` with all schema fields; FAIF repo — section in `docs/gaps.md`
- [ ] No duplicates created: similar records reviewed first via `--list`
- [ ] Record exported to framework inbox: `node scripts/feedback-command.js export`
- [ ] Record is either `open` (requires improvement) or `resolved` (gap already closed)
- [ ] Host: `feedback export` executed when ready (status `DEFERRED` allowed — this is not data loss)

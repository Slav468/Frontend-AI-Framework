# Gap Log (framework feedback)

In an **installed project** this file is a pointer, not a log. Gaps in the
framework — a missing skill, a rule that did not cover the task, a workflow that
forced a workaround — are reported with:

```bash
npm run report-gap
```

Records are written as structured JSON under `.faif/feedback/` in this project
(local, versionable, agent-agnostic) and are exported for human review:

```bash
faif feedback export
```

Export is idempotent by id. Until a framework target is configured the export
reports `DEFERRED` and the records stay local — nothing is lost, and exporting
can be retried later. Configure the target with `FAIF_ROOT`, or by reinstalling
so the installer records the framework location.

**Human-in-the-loop:** exporting only delivers records for review. Rules,
skills, policies, personas and runtime are never changed automatically.

In a **framework checkout** the same path is the canonical log written by
`npm run report-gap` there; see `scripts/report-gap.js` and
`scripts/feedback-command.js`.

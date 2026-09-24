# Evidence Schema P6

FAIF runtime events use `evidence-event-schema-v1`.

Each event requires:

- `schemaVersion`
- `eventId`
- `at`
- `type`
- `runId`

Known event types have additional required fields. Unknown event types are rejected so evidence contracts cannot silently drift.

Validate an existing event stream:

```bash
npm run evidence:events -- --project=./examples/crud
```

Runtime validates every event before persistence. This is a contract check, not a semantic claim about the event contents.

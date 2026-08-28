# Decisions (ADR log)

Record significant architecture and product decisions so the agent doesn't re-litigate
them or contradict them. This file is filled in by the user (`provided by user`) or
extracted during analysis (`confirmed from: <path>`), never invented.

## Fill-in template (ADR entry)

```markdown
## <title> — <YYYY-MM-DD>

- **Status:** proposed | accepted | superseded
- **Context:** why the decision exists (constraint / problem / trade-off).
- **Decision:** what was chosen, in one or two sentences.
- **Consequences:** what this enables and what it costs/forbids.
- **Source:** confirmed from: `<path>` | provided by user | needs human
```

## Referenced by

- `/clarify-task`, `/sync-context` — read before proposing architecture changes.
- `policies/architecture/change-policy.md` — a change that contradicts a logged
  decision requires either an explicit override or a new `superseded` entry.

## Rules

- Log decisions that affect architecture, API contracts, data ownership or
  performance/security boundaries — not implementation trivia.
- When superseding: mark the old entry `superseded` and link to the new one.
- Never rewrite history; append new entries.
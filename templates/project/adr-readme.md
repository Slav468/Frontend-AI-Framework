# Architecture Decision Records

Full decision records for **this project** live in this directory; the short
index (status plus one-line rationale) lives in the project context layer under
`context/decisions.md`.

## When to add a record

Add one when a choice constrains future work: a framework or storage decision, a
deliberate version pin or downgrade, a removed capability, a boundary that later
code must respect. Routine work does not need a record.

## File naming

```text
NNNN-short-kebab-title.md
```

`NNNN` is the next unused number, zero-padded to four digits. Never renumber
existing records.

## Record format

```markdown
# <Decision title>

- **Status:** proposed | accepted | superseded
- **Date:** YYYY-MM-DD

## Context

What constraint, problem or trade-off made this necessary?

## Decision

What was chosen?

## Alternatives

What else was considered, and why it was not chosen?

## Consequences

What this enables; what it costs or forbids.

## Source

provided by user | confirmed from: `<path>` | needs human
```

## Superseding

Keep the old file, set its status to `superseded` and add a line pointing at
the new record. History is append-only — a rewritten record hides the reasoning
that led to the current design.

## Scope

Records here describe this project only. Decisions about the framework that
installed the agent belong to the framework, and one task's local choices stay
in that task's checkpoint.

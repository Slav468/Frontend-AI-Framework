# Writing Workflows

A Workflow describes a repeatable sequence of actions. Like skills, workflow
files are **deltas** on top of the shared process in `workflows/CONTRACT.md`
— state only what this scenario changes, don't repeat CONTRACT's 7 generic
steps.

## Frontmatter

```yaml
---
name: Human-readable title
type: workflow
category: analysis | development | maintenance | release | review | writing
---
```

Category matches the file's parent directory under `workflows/`. (A handful
of foundational workflow files predate this convention and intentionally
carry no frontmatter — `workflows/CONTRACT.md` itself, plus any file that is
still just prose stages rather than a CONTRACT delta; new workflow files
should always include it.)

## Body sections

- **When to use** — the concrete signs this scenario is the operator.
- **Category specifics** — the steps, checkpoints and traps of this scenario,
  layered on top of `workflows/CONTRACT.md`'s Understand → Report loop.
- **Done-when** — the verifiable finish condition for this scenario.

Prefer explicit stages, decision points, validation gates and completion criteria.

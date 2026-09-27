# Decisions (ADR log)

Significant decisions about **this project**, with the reason they exist, so the
agent does not re-litigate or contradict them.

This file describes the **Host Project Context**. Framework decisions about FAIF
itself never belong here, and one task's local choices never belong here either.

## Purpose

One decision per section. Append-only: supersede, never rewrite history.

## Required information per decision

- **Status** — proposed | accepted | superseded
- **Context** — the constraint, problem or trade-off that made it necessary
- **Decision** — what was chosen, in one or two sentences
- **Consequences** — what this enables and what it costs or forbids
- **Source** — `provided by user` | `confirmed from: <path>` | `needs human`

## Confirmed facts

Decisions recorded so far: _none yet — add the first entry below when the user
or the repository actually settles a question._

## Constraints

- One decision per section; a section that is still an open question is not a
  decision yet and belongs in _Unknowns_.
- A decision that only exists because another project made it is not this
  project's decision — it is noise here.
- Never restate a version observed in the manifest as a decision; that is a
  fact for `stack.md`.

## Unknowns

Open questions stay visible here until they are settled:

```text
- <question> — why it is still open — needs human
```

Do not close an unknown by writing a plausible decision.

## Update rules

1. A decision without a `Source` line is a guess — mark it `needs human`.
2. Rollbacks are decisions: record the failed attempt and the error it produced.
3. Supersede with an explicit pointer; keep the old entry readable.
4. A version choice is a decision only when it was _asked for or justified_; a
   version observed in the project is a fact for `stack.md`, not a decision.

## Referenced by

- Command: `/analyze-project`, `/create-feature`
- Policy: `policies/dependencies/version-policy` (avoid unrelated upgrades)
- Full ADR text: `docs/adr/` — the short form lives here

---

> Sourcing: `provided by user` or `confirmed from: <path>` in this repository.
> Never copy decisions from another project, another host installation or the
> FAIF repository.

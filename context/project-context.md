# Project Context

Describe project purpose, users, constraints, non-goals and important product boundaries.

## Fill-in template

- **Purpose** — what the product does for whom. _(needs human — not in code)_
- **Users** — who uses it and their key needs. _(needs human)_
- **Constraints** — performance, a11y, compliance, browser targets. _(confirm from repo if rooted in config; else human)_
- **Non-goals** — explicitly out of scope. _(needs human)_
- **Product boundaries** — important invariants that code must preserve. _(needs human)_
- **Known risks / TODOs** — surfaced during analysis. _(confirmed from: code/TODOs)_

## Referenced by

- Command: `/analyze-project`, `/init-context`, `/clarify-task`
- Kept small; a stable orientation for any task.

---

> Sourcing: product semantics (purpose/users/non-goals) cannot be extracted from
> code — mark `needs human` unless the user states them (`provided by user`).

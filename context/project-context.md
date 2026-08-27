# Project Context

Describe project purpose, users, constraints, non-goals and important product boundaries.

## Fill-in template

- **Purpose** — what the product does for whom. *(needs human — not in code)*
- **Users** — who uses it and their key needs. *(needs human)*
- **Constraints** — performance, a11y, compliance, browser targets. *(confirm from repo if rooted in config; else human)*
- **Non-goals** — explicitly out of scope. *(needs human)*
- **Product boundaries** — important invariants that code must preserve. *(needs human)*
- **Known risks / TODOs** — surfaced during analysis. *(confirmed from: code/TODOs)*

## Referenced by

- Command: `/analyze-project`, `/init-context`, `/clarify-task`
- Kept small; a stable orientation for any task.

---
> Sourcing: product semantics (purpose/users/non-goals) cannot be extracted from
> code — mark `needs human` unless the user states them (`provided by user`).

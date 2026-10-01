# Frontend AI Framework — Workflows

Workflows orchestrate Rules, Standards, Personas and Skills into a predictable
sequence of engineering actions.

All `workflows/*.md` files are **deltas** over the canonical process in
`workflows/CONTRACT.md` (Understand → Inspect → Plan → Execute → Validate →
Review → Report). Each delta states only what its scenario changes: when to
use it, the category-specific steps and traps, and the done-when condition.

Load `workflows/CONTRACT.md` once per task, then apply the delta of the
matched workflow. When a task spans categories, merge their deltas and
deduplicate — the process loop stays the same.

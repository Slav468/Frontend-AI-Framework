# Architecture Context

How **this project** is structured: feature boundaries, shared modules, data
access, state ownership and the server/client split — separated into what
exists today and what is merely planned.

## Purpose

Keep structural facts and structural intentions apart, so a plan is never
mistaken for an implemented boundary.

## Required information

### Implemented (observed)

- **Layout** — where the entrypoints, features and shared modules live.
- **Feature boundaries** — which directories own which domain.
- **Data access** — how data is read and written, and from where.
- **State ownership** — which store owns which state, and why.
- **Server/client split** — what renders on the server, where `"use client"`
  starts, and what the boundary buys.

### Planned (not implemented yet)

- Intended additions, each marked `planned` with the reason it is not built.

## Confirmed facts

_Nothing observed yet — fill this section from the actual tree and imports.
Do not describe the intended design here._

## Project decisions

Structural choices with alternatives and trade-offs live in `decisions.md`;
this file links to them rather than restating them.

## Constraints

- Every "implemented" claim must point at a real path or symbol.
- A folder that exists but is empty is `planned`, not `implemented`.
- Framework or layer conventions come from the installed rules, not from
  another project's layout.

## Unknowns

Areas not yet examined stay `needs human`; do not guess a boundary from the
folder name alone.

## Update rules

1. Move an item from _Planned_ to _Implemented_ only when code proves it.
2. When a boundary changes, update this file in the same change that moves the
   code.
3. Keep one source per fact: this file owns structure, `stack.md` owns versions,
   `conventions.md` owns naming.

## Referenced by

- Command: `/analyze-project`, `/create-feature`
- Policy: `policies/architecture/*`

---

> Sourcing: structure `confirmed from` the actual directory tree and imports;
> design rationale → `needs human` or `decisions.md`.

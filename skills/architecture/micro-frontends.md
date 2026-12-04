---
name: Micro Frontends
description: Micro-frontend architecture — integration models (build-time, runtime,Module Federation), shared state/contracts, isolation and when NOT to split.
tier: extended
tags:
  - architecture
---

# Micro Frontends

Micro-frontends split a frontend into independently deliverable apps composed
into one experience. They solve an *organization* problem (many teams, one
product) with technical overhead — the decision must start there.

## When To Use

- Multiple teams need independent deploy cadence over one product surface;
  migrating a monolith incrementally; genuinely separate products sharing a
  shell. Not for: one team wanting "cleaner architecture" — modular monolith
  wins that fight (`skills/architecture/codebase-design`).

## Integration models

- **Build-time composition** (monorepo packages, one pipeline) — simplest,
  fastest; independence only in code organization. The default until a real
  deployment-cadence need exists.
- **Runtime composition — iframes** (micro-sites pattern): strongest
  isolation (styles, JS, storage), worst UX cost (seam integration, deep
  linking, a11y focus bridging). Choose when providers are fully
  independent/3rd-party.
- **Runtime composition — Module Federation (webpack/Rspack) or native ESM
  imports**: host+remotes share a runtime; independent deploys, shared
  framework singletons. The common choice for same-product team splits.
  Pin shared dependencies (`shared: { react: { singleton: true } }`) — two
  Reacts on a page is the classic corruption bug.
- **Web Components remotes**: framework-agnostic islands; good for
  cross-framework orgs, costlier DX for state/events.

## The contracts that matter

- **Shared dependencies are versioned contracts**: the host declares
  singletons; remotes declare required ranges; CI checks compatibility —
  a remote silently shipping its own framework copy fails at runtime,
  far from the cause.
- **Cross-app state**: keep global state minimal and explicit — auth
  session, locale, theme via URL/storage/events or a tiny shared store;
  anything richer is a shared package, not an event bus.
- **Cross-app navigation** uses URLs/routing contract, not function calls
  (deep links must survive a remote being absent — design the
  "remote down" state: error boundary + retry + honest message
  (`skills/ui/empty-states`).
- **Design system** as the consistency layer: shared tokens + components
  package (`skills/design/design-system-component`) — without it, five
  teams ship five button designs.

## Isolation and delivery

- Style isolation: scoped styles/shadow DOM or naming conventions enforced
  by lint — one global reset in a remote leaks into the host.
- Independent CI per remote: each builds, tests and deploys alone; contract
  tests (the shared deps + event/URL contracts) run in both host and
  remote pipelines.
- Observability per remote with a correlation id through the shell — a bug
  in a remote must be attributable in minutes.

## Rules

- Written ADR for the split: teams, cadence, model chosen, shared
  dependency list. No split without the org rationale.
- Every remote renders a designed fallback state when absent.
- No cross-remote DOM access or store reaching into another app's internals —
  contracts only.

## Checkpoints

- Integration model matches independence need (build-time default).
- Shared singletons pinned and CI-checked; no duplicate framework runtimes.
- Fallback states, URL contracts, and per-remote observability in place.

## Done-when

- Teams deploy independently through documented contracts, the composed
  experience survives any remote being down, shared dependencies exist
  exactly once at pinned versions, and the ADR justifies the overhead —
  or the architecture stayed a modular monolith on purpose.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.

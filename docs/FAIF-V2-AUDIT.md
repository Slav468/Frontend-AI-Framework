# FAIF v2 — Frontend AI Framework audit and implementation report

> **Status: HISTORICAL SNAPSHOT** — describes state at v1.4.9 (commit `bffd1cf`). The v2 routing overlay described here was implemented in later releases; see `config/routing-v2.json` and `scripts/route-task.js` for the current contract.

## Executive result

The v1.4.9 repository is structurally healthy: the existing validation suite passes, all 161 skills are reachable, all 30 playbooks are reachable, and all 15 eval
definitions pass freshness/structure checks.

The main weakness is not missing content. It is **runtime selection**: v1 describes routing through YAML triggers and `triggers/INDEX.md`, but broad path/keyword matches
can cause multiple domains to be considered at once. Large trigger include lists also make a route heavier than the actual task needs.

FAIF v2 therefore keeps the knowledge catalog intact and adds a deterministic routing overlay.

## Findings

### P0 — Routing is model-interpreted rather than deterministic

The canonical runtime depends on the agent reading `triggers/INDEX.md` and deciding what to load. This is portable, but it leaves selection quality to the model.

**v2:** `scripts/route-task.js` scores path and keyword evidence and returns a bounded route.

### P0 — Broad path triggers create false secondary domains

Examples include `accessibility` and `typescript` matching generic `*.ts`/`*.tsx` paths. A TypeScript file is not automatically an accessibility task.

**v2:** path weights are domain-specific; weak path-only evidence is not sufficient to load a secondary domain.

### P0 — Persona kits and trigger skill lists can duplicate heavily

A trigger can list many skills while the selected persona owns a large overlapping primary kit. Loading both wastes context.

**v2:** persona primary kits remain guaranteed; trigger skills are treated as task-specific extras and reduced to the top two evidence-backed skills per loaded trigger.

### P0 — Playbooks are too expensive as default context

Playbooks are end-to-end scenario documents. Loading every playbook attached to a trigger is unnecessary for ordinary implementation work.

**v2:** playbooks are available but loaded only when the task explicitly matches a playbook name. This makes them scenario references instead of default context.

### P0 — Version-specific rules must be resolved before loading

The React trigger currently references both React 18 and React 19 rules. That is safe for a catalog, but undesirable as runtime context.

**v2:** project `package.json` is inspected and the matching React major rule is selected. Example: React 18 resolves to `frontend/react-18` and excludes
`frontend/react-19`.

### P1 — No preferred working budget

The existing 35k token budget is a useful hard ceiling, but a 35k route can still be unnecessarily large for a normal coding task.

**v2:** 18k is the preferred working budget; 35k remains the hard ceiling.

### P1 — Task type is implicit

The same domain can require different behavior for create, debug, refactor, review, test, and architecture work.

**v2:** the router classifies the task before selecting the route.

## v2 routing contract

```text
Task
 → task type
 → path/keyword evidence
 → trigger scoring
 → top candidates
 → bounded loaded triggers (≤3)
 → primary persona
 → version resolution
 → persona primary kit
 → ≤2 task-specific skills per loaded trigger
 → explicit scenario playbooks only
 → dedupe
 → 18k preferred / 35k hard
 → implementation
 → verification
```

## Priority model

`policy > project convention > resolved stack rule > persona rule > task skill > example`

Evidence strength:

1. path match;
2. multi-word/domain-specific phrase;
3. domain keyword;
4. generic keyword.

Generic words such as `fix`, `component`, `type`, `fetch`, `layout`, `styles` must not be treated as strong domain evidence on their own.

## Before/after examples

### React form bug

**v1 tendency:** forms + React + TypeScript can expose large overlapping skill sets.

**v2 route:** forms + React; React Engineer primary persona; 13 skills; ~14.6k estimated tokens.

### Next.js dashboard

**v1 tendency:** Next.js + React + UI + TypeScript plus all trigger skills/playbooks can approach the 35k ceiling.

**v2 route:** Next.js + React + UI as candidate/loaded domains, Next.js Engineer primary persona, 16 skills, no automatic playbook load, ~15.4k estimated tokens.

### TypeScript review

**v1 tendency:** generic `*.ts` path can pull accessibility alongside TypeScript.

**v2 route:** TypeScript + review evidence; TypeScript Expert primary persona; ~9.6k estimated tokens.

## What was deliberately not changed

- The 161-skill knowledge catalog.
- Existing v1 trigger definitions as a compatibility contract.
- Existing persona ownership model.
- Existing 35k hard budget.
- Existing validation/evaluation gates.
- Existing adapter layouts.

The v2 layer is additive so existing installations remain compatible.

## Added files

- `config/routing-v2.json` — routing policy, budgets, priorities and version families.
- `docs/archive/PROFILE-FRONTEND-DEVELOPER-V2.md` — archived v2 execution profile (not a counted layer).
- `docs/ROUTING-V2.md` — routing design and runtime contract.
- `scripts/route-task.js` — deterministic routing diagnostic and route builder.

## Verification

The implementation was checked with:

- `npm run health` — passed (git artifact check skipped because the extracted archive is not a git checkout).
- `npm run validate` — passed.
- `npm test` — 85/85 tests passed.
- React 18 fixture — correctly resolved only `frontend/react-18`.
- Representative React/form and Next.js/dashboard routes — both remained under the preferred 18k budget.

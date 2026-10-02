# Stack Context

The canonical technology facts of **this project**: framework, language,
styling, testing, database, tooling, package manager and runtime.

Versions are **observed**, never assumed: a version is written here only with a
source line pointing at the manifest, the lockfile or the running runtime. This
template intentionally contains no version numbers — a template that ships
versions becomes a hidden version policy and goes stale silently.

## Purpose

Give version-sensitive work a grounded starting point instead of model priors.

## Required information

| Area                  | What to record                         | Where the fact comes from |
| --------------------- | -------------------------------------- | ------------------------- |
| Framework             | routing/UI framework                   | `package.json`            |
| Language              | language + strictness                  | `tsconfig.json`           |
| Styling               | approach + token source                | stylesheet entrypoints    |
| State (server/client) | library + where it is configured       | `package.json` + code     |
| Data / ORM            | driver + migrations                    | `package.json` + config   |
| Auth                  | library + adapter                      | `package.json` + config   |
| Testing               | runner + runner command                | `package.json` scripts    |
| Package manager       | name                                   | lockfile in the repo      |
| Runtime               | Node/npm constraint                    | `.nvmrc`, `package.json`  |
| Versions policy       | `follow package.json` / `pinned (<x>)` | user decision             |

## Confirmed facts

_Fill from detection or inspection, one row per area, with a `confirmed from:`
source. Leave a row as `needs human` when it was not actually checked — an
unknown is cheaper than a confident guess._

## Project decisions

Choices that are not derivable from the manifest (a deliberate downgrade, a
pinned peer conflict, a runtime floor) belong in `decisions.md`; this file only
links to them.

## Constraints

- Record the **resolved** version for anything version-sensitive, and the
  declared range next to it when they differ.
- Never mix what a tool "typically ships" with what this project has; a major
  mismatch is a finding, not a footnote.
- Detection lives in the framework runtime (`detect-context`,
  `dependency-intel`); re-run it after dependency changes instead of editing
  numbers by hand.

## Unknowns

Unverified areas stay `needs human`. Do not infer a version from a file name, a
lockfile of another project, or a neighbouring checkout.

## Update rules

1. A version changes only when the manifest, the lockfile or the runtime
   actually changes; update the source line with it.
2. If a fact contradicts the manifest, the manifest wins — fix this file.
3. Removing a row is allowed; inventing one is not.

## Referenced by

- Command: `/init-context`, `/onboard`, `/analyze-project`
- Policy: `policies/dependencies/version-policy`,
  `rules/general/tech-versions`

---

> Sourcing: `confirmed from: package.json` | `confirmed from: <lockfile>` |
> `confirmed from: runtime (<command>)` | `needs human`.

# VERSION RESOLUTION AUDIT

Audit of how Frontend-AI-Framework (FAIF) stores, states and enforces
**technology versions**, and why an agent working in a host project can end up
building against stale versions.

- **Scope:** read-only audit. No production code, runtime, router, agent
  contract or installer behaviour was changed.
- **Subject:** `Frontend-AI-Framework` @ `1.5.1` (commit `bffd1cf`).
- **Method:** repository-wide static analysis (manifests, config, rules,
  policies, skills, personas, prompts, workflows, playbooks, triggers, scripts,
  docs, CI) plus reading of the three machines that actually resolve versions:
  `scripts/detect-context.js`, `scripts/dependency-intel.js`,
  `scripts/route-task.js`.
- **Terminology:** _FAIF version_ = the framework's own version. _Technology
  version_ = a version of a library/runtime/toolchain FAIF recommends,
  installs, routes rules by, or pins in CI/examples. See §8.

## 0. Implementation Status (2026-09-27)

| Audit phase                                          | Status                             | Where                                                                                                                                                                                                                                         |
| ---------------------------------------------------- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Technology baseline registry                      | **implemented**                    | `config/technology-baseline.json` (technologies, rule families, compat groups, known conflicts, example-fixture role)                                                                                                                         |
| 2. Declared vs resolved detection                    | **implemented**                    | `scripts/version-resolver.js` — `declared`, `resolved`, `major`, `majorSource`, `source`, `status`, `confidence`; detection reuses `dependency-intel` instead of introducing a second version reader                                          |
| 3. Resolved version drives routing                   | **implemented**                    | `route-task.js` → `resolveVersionRulesFromBaseline()`: resolved major → declared major → unknown (never a guess). Hosts without a baseline keep the previous declared-based path                                                              |
| 4. Version-gated rule loading                        | **implemented**                    | version-gated siblings are pruned and only the resolved family is added; an unknown version keeps the generic family only. `triggers/react.yaml` still lists both families deliberately — pruning happens in the resolver                     |
| 5. Examples consistency                              | **implemented**                    | `scripts/test/version-resolver.test.js` fails when `examples/package.json` pins a version outside the baseline's supported majors unless it is declared in `knownConflicts`; the baseline marks examples as `fixture-only`                    |
| 6. Upgrade guardrail (classification)                | **implemented**                    | `scripts/dependency-guardrail.js` — `classify()` returns `preserve` / `explicit-upgrade-required` / `minor-within-major` / `unknown-current`; it never installs or upgrades                                                                   |
| 7. Unauthorized-change gate                          | **implemented**                    | `audit()` compares the manifest against `.faif/dependency-baseline.json` (or the committed manifest) and exits 1 on an unauthorised change; `--allow` / `FAIF_ALLOW_DEPENDENCY_CHANGE=1` authorise. Source-code changes are invisible to it   |
| Baseline-aware dependency intelligence               | **implemented**                    | `dependency-intel.js` tracks the baseline's technologies when a baseline exists and falls back to `dependencies-v2.json`                                                                                                                      |
| Agent-context delivery                               | **implemented**                    | `context-engine.js` exposes a bounded `versions` block (technology, declared, resolved, major, source, status, rule family)                                                                                                                   |
| Example versions as a universal baseline             | **deliberately not implemented**   | examples stay fixtures; nothing promotes them to framework-wide versions                                                                                                                                                                      |
| Automatic compatible-set resolution for greenfield   | **out of scope**                   | a new project resolves through its own scaffold/package manager; FAIF observes and verifies, it does not choose                                                                                                                               |
| Host runtime layer layout                            | **open finding**                   | runtime scripts resolve `triggers/`, `rules/`, `personas/` under `runtime/`, while an installed host keeps them one level up — pre-existing, blocks full host context/routing                                                                 |

---

## 1. Executive Summary

FAIF has **no single version source of truth**. What exists is four disconnected
mechanisms plus two policy documents of very different strength:

| Mechanism                                                         | What it does                                                                                                                                                    | Coverage                                                                            |
| ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `rules/general/tech-versions.md` (rule)                           | Full version hierarchy: user instruction → project `package.json`/lockfile → `context/stack.md` → latest stable (greenfield only); "never hardcode a version"   | complete, normative — **but not referenced by any trigger and not in `alwaysOn`**   |
| `policies/dependencies/version-policy.md` (alwaysOn)              | 5-bullet stub: respect lockfile, avoid unrelated major upgrades, record migration risk                                                                          | always loaded, but weak                                                             |
| `scripts/detect-context.js`                                       | Reads host `package.json`, `.nvmrc`, `engines`, lockfiles → writes `context/stack.md` + `context/dependencies.md` with `confirmed from:`                        | detection is **opt-in**; install never invokes it                                   |
| `scripts/dependency-intel.js` + `config/dependencies-v2.json`     | declared vs **resolved** (lockfile) versions, compatibility findings for 12 tracked packages, writes `.faif/dependencies.json`                                  | react/react-next only                                                               |
| `scripts/route-task.js` + `config/routing-v2.json.versionRules`   | version-gated rule families (react 18 → `rules/frontend/react-18.md`, 19 → `react-19.md`)                                                                       | react only, and keyed on the **declared** range, not the resolved version           |

Consequences observed in the audit:

1. **The strongest version policy is not routed.** `rules/general/tech-versions.md`
   is the only document that says "never install `pkg@X.Y.Z` from memory" and
   "do not proactively upgrade an existing project" — yet `grep -rn
   "tech-versions" triggers/*.yaml` returns **nothing**, and
   `config/routing-v2.json.alwaysOn` contains only the weak policy stub. An
   agent that only receives routed context never sees the real policy.

2. **Rule-family selection can pick the wrong delta.** `resolveVersionRules()`
   parses the first number out of the _declared_ range in `package.json`. A
   project declaring `^18` while resolving React 19 (or using an alias/override)
   receives the React 18 rule family; a lockfile-resolved major is never
   consulted, even though `dependency-intel` already knows it.
3. **Compatibility policy is two technologies wide.** `config/dependencies-v2.json`
   encodes only `react` and `react-next`. There is no compatibility model for
   TypeScript × ESLint/typescript-eslint, Vite × Vitest, Sass × Next, Zod ×
   Better Auth, Drizzle × Better Auth — i.e. exactly the peer conflicts that
   force rollbacks in real hosts.
4. **The only machine-pinned technology versions in the repo sit in
   `examples/package.json`** (12 exact pins, no ranges) and in CI
   (`node-version: [22, 24]`, release on 24). Nothing keeps them in a declared
   relationship with the policy documents; they are guarded only by
   `npm ci` + `examples/package-lock.json`.
5. **Nothing prevents an unauthorised upgrade.** The upgrade guardrails are
   prose (`version-policy`, `tech-versions`, `skills/architecture/migration-plan.md`,
   `skills/architecture/dependency-review.md`). No gate diffs `package.json`
   before/after a task, so "preserve existing versions" is advice, not an
   invariant.
6. **New-project flow is dynamic but unguided** (official CLIs, no pins — good),
   yet it never consults a compatibility policy, and after scaffolding nothing
   verifies that the resolved set is internally consistent.

In short: FAIF _describes_ version resolution well and _mechanises_ only a
React-shaped slice of it. The gap between the policy text and the enforced
mechanism is what allows stale-version projects to appear.

---

## 2. Current Version Sources

| Technology                                                 | Version                                                                            | Source                                                                                                                                      | Layer                 | Authoritative                          | Risk                                                                                                                                                                            |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FAIF (framework)                                           | `1.5.1`                                                                            | `package.json.version`                                                                                                                      | root manifest         | ✅ yes                                  | gated by `scripts/release.js`, `npm run health`                                                                                                                                 |
| FAIF (installed copy)                                      | `1.5.1`                                                                            | `<adapter>/agent-version.json` stamp (`framework`, `gitSha`)                                                                                | installer             | ✅ yes                                  | `doctor.js` verifies counts; version drift checked against repo                                                                                                                 |
| FAIF (host bootstrap)                                      | `FAIF framework version: 1.5.1`                                                    | generated by `scripts/adapter-runtime.js:52`                                                                                                | installer/runtime     | ⚠️ generated once, never overwritten   | stale in older hosts; now surfaced by `doctor.js` as `runtime bootstrap: … STALE`                                                                                               |
| Node (repo floor)                                          | `>=22.13.0`                                                                        | `package.json.engines.node`                                                                                                                 | root manifest         | ✅ for the repo's own toolchain         | silent mismatch with docs                                                                                                                                                       |
| Node (CI)                                                  | `[22, 24]` matrix, `release` on `24`                                               | `.github/workflows/validate.yml:21`, `release.yml:22`                                                                                       | CI                    | ✅ for CI                               | can drift from `engines` and from host guidance                                                                                                                                 |
| Node (host)                                                | `.nvmrc` → `engines.node` → `null`                                                 | `scripts/detect-context.js:detectRuntime()`                                                                                                 | script                | ✅ dynamic                              | returns `null` → no fact recorded                                                                                                                                               |
| React (rule family)                                        | `18` / `19`                                                                        | `config/routing-v2.json` `versionRules` + `scripts/route-task.js:134 resolveVersionRules()`                                                 | config + script       | ⚠️ partial                             | keyed on **declared** range; only `react` declared                                                                                                                              |
| React (compat signal)                                      | `reactMajor 19 + nextMajorMin 15` → compatible; `19 + ≤14` → review                | `config/dependencies-v2.json.compatibility`                                                                                                 | config                | ⚠️ advisory                            | no other technology covered                                                                                                                                                     |
| Tracked packages                                           | 12 names, no versions                                                              | `config/dependencies-v2.json.trackedPackages`                                                                                               | config                | ✅ list authority                       | omits `zod`, `drizzle-orm`, `better-auth`, `@radix-ui/*`, `@types/*`, `sass` is present, `@testing-library/*`                                                                   |
| Declared vs resolved                                       | runtime                                                                            | `scripts/dependency-intel.js` (manifest + `package-lock.json` / `pnpm-lock.yaml` / conservative yarn/bun)                                   | script                | ✅ evidence                             | opt-in (`--write` → `.faif/dependencies.json`)                                                                                                                                  |
| examples: react / react-dom                                | `19.2.8` (exact)                                                                   | `examples/package.json`                                                                                                                     | examples              | ✅ for the examples workspace           | exact pins rot; no policy relation                                                                                                                                              |
| examples: @types/react / @types/react-dom                  | `19.2.18` / `19.2.5` (exact)                                                       | `examples/package.json`                                                                                                                     | examples              | ✅                                      | rot                                                                                                                                                                             |
| examples: typescript                                       | `7.0.2` (exact)                                                                    | `examples/package.json`                                                                                                                     | examples              | ✅                                      | **known ecosystem friction**: a real host could not install TS 7 (peer `typescript-eslint <6.1.0`) and had to roll back to `6.0.3`; the repo ships no compatibility statement   |
| examples: vitest                                           | `4.1.11` (exact)                                                                   | `examples/package.json`                                                                                                                     | examples              | ✅                                      | rot; a real host ran `5.x` — two different majors, no guidance                                                                                                                  |
| examples: jsdom                                            | `30.0.1` (exact)                                                                   | `examples/package.json`                                                                                                                     | examples              | ✅                                      | rot                                                                                                                                                                             |
| examples: @testing-library/react / jest-dom / user-event   | `16.3.3` / `7.0.1` / `14.6.6` (exact)                                              | `examples/package.json`                                                                                                                     | examples              | ✅                                      | rot                                                                                                                                                                             |
| examples: zod, @tanstack/react-query                       | `4.5.2`, `5.102.8` (exact)                                                         | `examples/package.json`                                                                                                                     | examples              | ✅                                      | rot                                                                                                                                                                             |
| Version hierarchy policy                                   | user → `package.json`/lockfile → `context/stack.md` → latest stable (greenfield)   | `rules/general/tech-versions.md`                                                                                                            | rule                  | ✅ normative                            | **not routed** (no trigger, not in `alwaysOn`)                                                                                                                                  |
| Version policy (routed)                                    | respect PM+lockfile, avoid unrelated majors, record risk, verify compatibility     | `policies/dependencies/version-policy.md`                                                                                                   | policy (`alwaysOn`)   | ✅ loaded                               | much weaker than the rule                                                                                                                                                       |
| Add-dependency policy                                      | 4 checks before adding a package                                                   | `policies/dependencies/dependency-policy.md`                                                                                                | policy (`alwaysOn`)   | ✅ loaded                               | contains no version-sync requirement (audit finding `GAP-20260927-005`)                                                                                                         |
| Onboarding policy row                                      | `follow package.json` / `pinned by user` / `latest stable`                         | `scripts/onboard.js:75`, `commands/onboard.md`                                                                                              | script/command        | ✅ user-owned                           | free text; user claims with digits are marked "version unverified, package.json wins"                                                                                           |
| Persona bias                                               | "idiomatic React 19"                                                               | `personas/react-engineer.md:3` (frontmatter `description`)                                                                                  | persona               | ⚠️ soft                                | biases React guidance regardless of the host's major; not version-gated                                                                                                         |
| FAIF install sources                                       | `git clone …/Frontend-AI-Framework.git` (no tag)                                   | `USAGE.md:90`                                                                                                                               | docs                  | ⚠️                                     | clones whatever `main` is; no version pin in install instructions                                                                                                               |
| Scaffolding                                                | "use the framework's official CLI (e.g. `create-next-app`, `npm create vite`)"     | `workflows/development/project-init.md:85`                                                                                                  | workflow              | ✅ dynamic (no pins)                    | no compatibility policy applied at scaffold time                                                                                                                                |
| Scaffolding pins                                           | none found                                                                         | grep for `pkg@X.Y.Z`, `npx --yes`, `@latest` in `skills/`, `prompts/`, `commands/`, `workflows/`, `playbooks/`, `standards/` → **0 hits**   | —                     | ✅                                      | —                                                                                                                                                                               |

Deliberately absent (verified by grep): no hardcoded `pkg@version` install
commands and no `npx …@latest` in prompts/skills/personas/templates/installer.
The framework's _behavioural_ layers are clean; the _machine_ layers
(examples, config matrices, CI, persona description) carry the versions.

---

## 3. Duplicate / Conflicting Versions

1. **Two policies, different strength, different reach.** `rules/general/tech-versions.md`
   (complete hierarchy, not routed) vs `policies/dependencies/version-policy.md`
   (5 bullets, alwaysOn). An agent can obey the stub and ignore the full policy.
2. **Declared vs resolved major for the React rule family.**
   `route-task.js:extractVersion()` reads `package.json` and matches the first
   number; `dependency-intel.js` already computes lockfile-resolved majors and
   even emits a `declared-vs-resolved` finding — but routing does not consume it.
3. **`react` guidance can conflict with itself in a host.** `triggers/react.yaml`
   includes `frontend/react-19.md` **and** `frontend/react-18.md`; the pruning
   happens only in `route-task.js`. An agent that reads the installed
   `.cline/rules/` directory directly (a common path in hosts) sees both files.
4. **Persona vs host.** `personas/react-engineer.md` is described as
   "idiomatic React 19" — an unconditional version bias in frontmatter that no
   gate reconciles with a React 18 host.
5. **Node floors in three places.** `engines.node >=22.13.0`, CI matrix
   `[22, 24]`, release job pinned to `24`, CI comment "Node >= 22.13 is required
   by the examples toolchain (vitest 4 / jsdom 30)". A change to the examples'
   toolchain could silently raise the real floor.
6. **Examples vs the ecosystem.** `examples/package.json` pins
   `typescript 7.0.2` and `vitest 4.1.11`; a real host in the wild had to hold
   TypeScript at `6.0.3` (peer conflict) and ran `vitest 5.x`. The repository
   contains no statement reconciling "the stack FAIF demonstrates" with "the
   stack FAIF can actually install".
7. **Tracked-package list vs technologies FAIF actually recommends.** FAIF
   documents Next.js/Drizzle/Better Auth/Radix in skills, standards and
   templates, yet `trackedPackages` covers none of `zod`, `drizzle-orm`,
   `better-auth`, `@radix-ui/*` — i.e. those never appear in dependency
   intelligence output.

---

## 4. Hardcoded Version Sources

| Kind                   | Location                                                                                                                                   | Note                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| Exact pins             | `examples/package.json` (12 packages)                                                                                                      | the largest machine version store in the repo; guarded only by the examples lockfile   |
| Compatibility matrix   | `config/dependencies-v2.json` (`react`, `react-next`)                                                                                      | hardcoded majors, react-only                                                           |
| Rule-family map        | `config/routing-v2.json` `versionRules.react`                                                                                              | hardcoded 18/19                                                                        |
| Runtime floor          | `package.json` `engines.node`                                                                                                              | repo-only, not propagated to hosts as guidance                                         |
| CI floors              | `.github/workflows/validate.yml:21`, `release.yml:22`                                                                                      | duplicate of the floor decision                                                        |
| Persona wording        | `personas/react-engineer.md:3`                                                                                                             | "idiomatic React 19"                                                                   |
| Docs prose             | `docs/CONVENTION-DEPENDENCY-INTELLIGENCE-V2-8.md:49`, `USAGE.md:320-325`, `docs/FAIF-V2-CHANGES.md:93-94`, `docs/FAIF-V2-AUDIT.md:39-41`   | describe version-aware routing; accurate for react, silent about everything else       |
| Install docs           | `USAGE.md:90`                                                                                                                              | `git clone` without a tag → host version is whatever `main` is                         |

Clean (verified): `templates/**` (code snippets, no manifests),
`snippets/**`, `commands/**`, `prompts/**`, `skills/**` contain no version
constants and no pinned install commands.

---

## 5. New Project Flow

```text
npm run onboard -- <project>            (scripts/onboard.js, commands/onboard.md)
  └─ survey: stack, package manager, "Versions policy"
             (follow package.json | pinned by user | latest stable)
  └─ workflows/development/project-init.md
       1. survey answers → context/stack.md + ADR entries
       2. scaffold with the official CLI (create-next-app / npm create vite)  ← versions come from the CLI
       3. tooling (ESLint, formatter, test runner, hooks)
       4. folder structure
       5. fill context/*
       6. commit baseline
  └─ node scripts/detect-context.js <project> --deep     (commands/init-context.md)
       → context/stack.md, dependencies.md, folder-structure.md, conventions.md
```

Where versions actually come from: **the scaffolding CLI and the package
manager**, i.e. fully dynamic — and then `detect-context` records what landed.
The user survey can pin versions, and the script marks version-shaped answers
as unverified so `package.json` wins.

What is missing on this path:

- no compatibility policy is consulted before or after scaffolding
  (`dependencies-v2.json` compat rules are only used by `dependency-intel`);
- nothing verifies that the freshly resolved set is internally consistent
  (e.g. React major vs Next major vs TypeScript vs ESLint peer ranges);
- FAIF's own "recommended" stacks (e.g. the Next.js + Drizzle + Better Auth
  profile in `context/project-context.md` and the ADRs) are prose, not machine
  data, so an agent asked for "a modern Next.js app" has no version set to
  resolve against and falls back to the CLI default.

---

## 6. Existing Project Flow

```text
node scripts/detect-context.js <project> [--deep]     → context/* with "confirmed from:"
node scripts/dependency-intel.js <project> [--write]  → declared vs resolved + compatibility findings
                                                          → .faif/dependencies.json
route-task.js resolveVersionRules()                   → version-gated rule family (declared major)
context-engine.js                                      → additive merge of routed includes
```

Upgrade authority today is **prose only**:

- `policies/dependencies/version-policy.md`: "Avoid unrelated major upgrades."
- `rules/general/tech-versions.md`: "Do not proactively upgrade an existing
  project to latest stable"; "If the requested version conflicts … surface the
  conflict and ask".
- `skills/architecture/migration-plan.md` and
  `skills/architecture/dependency-review.md`: require an inventory, ordering by
  risk, per-step verification and a rollback story.

Gaps in this flow:

- **Detection is opt-in.** `install-agent.js` does not run `detect-context` or
  `dependency-intel`; a freshly installed host has no version facts until a
  command/command-prompt is invoked (`/init-context`).
- **No upgrade guardrail.** No gate compares the manifest before/after a task;
  `scripts/verification.js` inspects code and files, not `package.json`. An
  agent that upgrades "while it is at it" violates policy with nothing to stop it.
- **Nothing re-resolves after a change.** If an upgrade _is_ requested and
  performed, there is no step that re-runs detection, re-resolves the React rule
  family, or records the new resolved versions.
- **Compatibility checks are advisory and partial** — they surface findings
  (`review` status) but do not gate the task.

---

## 7. Upgrade Risks

1. **Silent major bump.** Advice-only guardrails; no manifest diff gate. Highest
   severity because it is invisible until runtime or CI breaks.
2. **Wrong rule family after a resolved-vs-declared divergence.** Routing keys
   on the declared range; a lockfile-resolved different major silently loads the
   wrong React delta.
3. **Examples rot as the ecosystem's only hard version store.** `typescript 7.0.2`
   and `vitest 4.1.11` are pinned by hand; nothing states the peer constraints
   that made a real host fall back to `6.0.3`/`5.x`, so FAIF demonstrates a
   combination it does not endorse.
4. **Persona/rule bias on non-matching hosts** ("idiomatic React 19" on React 18).
5. **No-facts fallback.** When detection was never run, the agent has no
   `stack.md`/`.faif/dependencies.json` and falls back to model priors — the
   exact path that produces "projects with old versions".
6. **Unpinned install docs.** `git clone …` (no tag) means host versions are
   undefined; `doctor` catches drift only after the fact.
7. **CI/repo floor divergence.** `engines` and the CI matrix are edited
   independently.

---

## 8. FAIF vs Technology Version Separation

The two namespaces coexist and are **not** conflated, but they are not
mechanically separated either:

- FAIF version: `package.json.version` (`1.5.1`) → `CHANGELOG.md` →
  `scripts/release.js` (bump + changelog) → `agent-version.json` stamp in hosts
  (`doctor.js` compares counts and version) → `adapter-runtime.js` writes
  `FAIF framework version: X` into the host bootstrap. Gated by
  `npm run health` (version-drift check) and `scripts/release.js`.
- Technology versions: distributed (see §2). No single file, and **no health or
  validation gate covers them** — `npm run health` checks FAIF-version sources
  only.
- The two are separated by _convention and naming_ (`FAIF framework version:`
  label, `agent-version.json` field names). The one real cross-namespace defect
  found in this audit cycle was a host bootstrap advertising `1.5.0` while the
  framework was `1.5.1`; it was only surfaced after `doctor.js` gained the
  `runtime bootstrap: … STALE` check (commit `bffd1cf`). That check is a
  presentation-level guard, not a namespace-level invariant.

---

## 9. Current Architecture

```text
                      ┌──────────────────────────────┐
user instruction ───► │ rules/general/tech-versions  │ (normative, NOT routed)
                      │ 4-level hierarchy            │
                      └──────────────────────────────┘
                      ┌──────────────────────────────┐
alwaysOn  ──────────► │ policies/dependencies/*     │ (loaded; weak on versions)
                      └──────────────────────────────┘

detection (opt-in)   detect-context.js  ──► context/stack.md, dependencies.md
                      dependency-intel.js ──► .faif/dependencies.json (declared vs resolved)
                      (NOT invoked by install-agent)

routing (runtime)    route-task.js resolveVersionRules()  ◄── config/routing-v2.json versionRules
                      (react 18/19 only; keyed on DECLARED major)

pinning (CI/examples) examples/package.json  (12 exact pins, no policy link)
                      .github/workflows/*  (node 22/24)

gaps:  no baseline registry · compat matrix = 2 technologies · no upgrade
       guardrail · strongest policy unrouted · install does not detect
```

---

## 10. Target Architecture

Not "update everything to latest" — a **resolution architecture**:

```text
NEW PROJECT
  new project
    → resolve current stable *compatible* versions
        (baseline ranges + ecosystem constraints, not single numbers)
    → compatibility policy check
        (peer/engine/major matrix; unknown combos → explicit review, not silent pass)
    → install
        (official CLIs or framework-managed install list; never a hardcoded pin)
    → detect & verify
        (detect-context + dependency-intel run as part of onboarding)
    → record resolved facts
        (context/stack.md: declared range + RESOLVED version + policy row)

EXISTING PROJECT
  existing project
    → detect existing versions
        (manifest + lockfile, majors, engines, .nvmrc)
    → preserve existing versions
        (baseline = constraints/compatibility, NOT a target to converge to)
    → upgrade only on explicit user request
        (request recorded; migration plan required; ADR on the decision)
    → post-upgrade re-detection + rule-family re-resolution + parity check
```

Cross-cutting invariants the target must provide:

1. **No pin without provenance.** Every machine-readable version in the repo
   states its source and its allowed range; a bare exact pin is a gate failure.
2. **One resolver, one answer.** Detection (declared/resolved), routing
   (version rules) and onboarding policy must read the same baseline, so they
   cannot disagree.
3. **Upgrade is an explicit, recorded, verified act.** A manifest diff is
   evidence; an unexplained diff blocks completion.
4. **No silent divergence from the lockfile.** Routing must use the resolved
   major when a lockfile exists.

---

## 11. Recommended Single Source of Truth

**One declarative registry, consumed by every machine, overridable per project:**

```text
config/technology-baseline.json
{
  "schemaVersion": 1,
  "policy": { "defaultVersionsPolicy": "follow package.json",
              "greenfield": "resolve compatible stable set" },
  "technologies": {
    "next":     { "package": "next",              "supportedMajors": [16],
                  "scaffold": "create-next-app",  "rules": {"16": "frontend/nextjs"} },
    "react":    { "package": "react",             "supportedMajors": [18, 19],
                  "rules": { "18": "frontend/react-18", "19": "frontend/react-19" } },
    "typescript": { "package": "typescript",      "constraint": "peer-compatible with typescript-eslint" },
    …
  },
  "compatGroups": [ { "members": ["react", "next"], "rules": [ … ] } ],
  "knownConflicts": [ { "technology": "typescript", "blockedBy": "typescript-eslint <6.1.0", "evidence": "GAP-…" } ]
}
```

Consumers (each one already exists, so no new machinery):

| Consumer                           | Uses                                                                 |
| ---------------------------------- | -------------------------------------------------------------------- |
| `detect-context.js`                | writes resolved versions + policy row, referencing the baseline      |
| `dependency-intel.js`              | replaces its own `trackedPackages`/`compatibility` copies            |
| `route-task.js`                    | `versionRules` moves here (one definition, resolved-major aware)     |
| `onboard.js` / `project-init.md`   | scaffold guidance + policy questions derive from the baseline        |
| `doctor.js`                        | reports baseline drift (host tech vs supported majors)               |
| `npm run health`                   | fails on an unpinned/out-of-baseline version anywhere it is pinned   |
| `examples/`                        | pins become _generated or checked_ against the baseline              |

Human authority stays where it is: `context/stack.md` (`Versions policy` row)
remains the per-project override; the FAIF version stays in `package.json`.
The baseline governs _what is supported and how it is detected_, never the
project's own choices.

---

## 12. Migration Plan

No step changes runtime behaviour before its gate exists.

| Phase   | Outcome                                                                                                                                                   | Gate                                                                                      |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 0       | this audit                                                                                                                                                | ✅                                                                                         |
| 1       | `config/technology-baseline.json` + schema validator; `versionRules`/`trackedPackages`/`compatibility` become references, not copies                      | baseline validates; existing outputs byte-identical                                       |
| 2       | lint rule: no exact version pins outside the baseline / examples lockfile (with an explicit allowlist)                                                    | `npm run validate` fails on a planted pin                                                 |
| 3       | routing consumes the baseline and resolves the **resolved** major (lockfile first, declared as fallback)                                                  | react 18/19 fixtures pass **and** a declared-18/resolved-19 fixture picks the 19 family   |
| 4       | examples pins validated against the baseline (compatibility groups), `knownConflicts` honoured                                                            | a conflicting combo fails `npm run health` before CI                                      |
| 5       | upgrade guardrail: verification diffs the manifest before/after; unexplained diff → `review` finding + ADR prompt                                         | planted silent upgrade fails the gate                                                     |
| 6       | detection at onboarding (opt-in flag first): install or `/init-context` runs `detect-context` + `dependency-intel` and writes `.faif/dependencies.json`   | fresh install ends with version facts present                                             |
| 7       | policy unification: fold `tech-versions.md` into `policies/dependencies/version-policy.md`, keep one normative document and **route it** (`alwaysOn`)     | a dependency task's routed context contains the full policy                               |

---

## 13. Tests Required

1. **Baseline schema** — every entry has package, majors, detection source, and
   either `rules` or an explicit "no version-gated rules".
2. **No-duplication** — routing config, dependency config and policy contain no
   version literals that are absent from the baseline (except documented examples).
3. **Rule-family resolution** — one test per family, not only react; plus
   _declared 18 / resolved 19_ and _no lockfile_ fallbacks.
4. **Compatibility matrix** — compatible pair → pass; conflicting pair → `review`
   with a reason; unknown pair → explicit unknown (never silent pass).
5. **Pin lint** — a planted `pkg@1.2.3` in a rule/skill/prompt fails; the
   examples lockfile is allowlisted.
6. **Upgrade guardrail** — task changes `package.json` without an explicit
   request → verification emits `review`; with a recorded request + plan → pass.
7. **Onboarding** — scaffolded project with a conflicting resolved set is
   detected and reported before feature code is written.
8. **No-facts behaviour** — host without `package.json`/lockfile yields
   `NO_FACTS`, never a guessed version.
9. **Parity** — examples majors ⊆ baseline supported majors; `npm run health`
   fails otherwise.
10. **Namespace separation** — a test asserting FAIF version sources and
    technology version sources never share a file/field.

---

## 14. Open Questions

1. **Ranges or pins in the baseline?** Ranges keep the repo offline-friendly
   (package manager resolves) but need periodic human refresh; pins are exact
   but rot. Recommendation: ranges + `knownConflicts`.
2. **Does resolution ever use the network** (`npm view`)? Offline design implies
   the baseline is the _only_ machine-readable input and freshness is a
   maintainer duty.
3. **Ownership**: which layer/PR gate may change the baseline
   (CONTRIBUTING's "where a change belongs" table needs a row)?
4. **TypeScript 7**: adopt when the peer ecosystem allows, or encode as a
   `knownConflict` until then? The examples workspace currently demonstrates the
   un-adoptable combination.
5. **Examples role**: keep as the compatibility canary (pinned, checked) or make
   it generated from the baseline?
6. **Who reviews the `pinned by user` claim** in `stack.md`? `onboard.js` marks
   it unverified, but nothing later reconciles it against the lockfile.
7. **Personas**: should version-flavoured descriptions (e.g. "idiomatic React
   19") be made version-aware like rule families, or stripped to version-neutral
   wording?
8. **Backward compatibility**: hosts installed before the baseline exists must
   keep working — the resolver chain needs a documented "baseline absent" path
   (today: `NOT CONFIGURED`).

---

_Audit produced without modifying production code, runtime, router, agent
contract or installer behaviour. The foreign working-tree change in
`docs/AGENT-ADAPTER-CONTRACT.md` was not touched._

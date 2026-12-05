# Lite-host install

**Status:** implemented · full host 82 scripts · lite host 76 scripts (`runtime-payload.js` → 82 scripts, lite core 76)
**Scope:** a second, explicit installation profile that ships only the mandatory core.

---

## 1. Full vs Lite

|                                         | Full (default)               | Lite                     |
| --------------------------------------- | ---------------------------- | ------------------------ |
| what ships                              | core + optional capabilities | core only                |
| scripts                                 | 82                           | 76                       |
| config                                  | 44                           | 44                       |
| agent config                            | 8                            | 8                        |
| bootstrap mentions the execution bridge | yes                          | no (it is not installed) |
| framework-level feedback commands       | available                    | not installed            |

Lite is a **profile, not a replacement**. Full install is the default and is the
same installation as before.

## 2. Install command / API

```bash
node scripts/install-agent.js cline --cwd=<project>            # full (default)
node scripts/install-agent.js cline --cwd=<project> --mode=lite
node scripts/install-agent.js cline --cwd=<project> --mode=bogus   # → error, exit 1
```

The mode is **explicit and never inferred**: `parseArgs` reads `--mode=`, the
installer validates it against `['full','lite']` and exits 1 on anything else.
There is no implicit detection, so a host can never be silently downgraded.

## 3. Payload calculation

Both profiles come from the same canonical planner — there is no second file list:

```js
const plan = runtimePayload.plan(ROOT); // scripts/runtime-payload.js
const payload = mode === 'lite' ? plan.core : plan;
```

The installer additionally refuses a lite install in which any optional module
appears in the core closure (`lite install would include an optional module: this
is a payload bug` → exit 1).

## 4. Core closure

76 modules: lifecycle (`runtime.js`), context (`context-engine.js` + children),
routing (`route-task.js`, `repo-intel.js`), agent abstraction (`agent-adapter-*`,
`agent-detector-*`, `agent-selection.js`), verification, impact/risk/review,
integrity + events, and the evidence cohort. `plan().core` is derived, never
hand-written; `plan.core.missingScripts` must be `[]` before a lite install runs.

## 5. Optional exclusion

Not installed in lite (each is a declared `OPTIONAL_ENTRYPOINTS` entry and none is
in the core closure):

```text
agent-executor.js   feedback-command.js   feedback-store.js
memory.js           rework-loop.js        report-gap.js
```

The lite **bootstrap** is mode-aware: it does not advertise `agent-executor.js` or
`feedback-command.js`, because a lite host does not contain them. The full host
bootstrap text is unchanged.

## 6. Tooling exclusion

Never shipped in either profile: `benchmark*`, `run-evals`, `evals-*`, `*-audit.js`,
`coverage`, `*-smoke`, `runtime-long-run`, `reproducibility*`, and
`dependency-guardrail.js`. `scripts/test/**` is not production runtime and is never
part of a payload.

## 7. Config closure

Derived from the closure that is actually installed, never "copy the whole config
directory":

```text
full configs 42   lite configs 42   (identical today)
unknownConfigReads: 0   (full and lite)
classified reads:   framework 45/43 · agent 2/2 · host 4/4   (full/lite)
```

Every `config` reference in the payload is classified into exactly one of three
shapes, and only the first two are install payload:

| Shape                              | Example                                | Shipped?                               |
| ---------------------------------- | -------------------------------------- | -------------------------------------- |
| `<framework>/config/*.json`        | `config/risk-model.json`               | yes — `plan.configs`                   |
| `<framework>/config/agents/*.json` | `config/agents/cline.config.json`      | yes — `plan.agentConfigs`              |
| `<project>/.faif/config/*.json`    | `.faif/config/framework-location.json` | **no** — owned by the consumer project |

A host-owned read is not a missing dependency, so the scan classifies it instead of
reporting it as unknown — and because it is classified, it can never widen a lite
payload with someone else's project config. A framework-shaped read that resolves to
no file is still reported, so the safety net is unchanged.

`plan()` also returns `configReads` (the per-class counts) so a host-only read stays
visible instead of being quietly absorbed. A lite host is verified against
`plan.core.configs` **and** against every `require('../config/*.json')` inside the
scripts it actually ships.

Note: 3 of the 45 framework config files (`agent-installation-v1.json`,
`memory-quality-v1.json`, `release-gates-v1.json`) are read only by repository
tooling — `doctor.js`, `agent-preflight.js`, release gates — which is itself the
proof that the payload is a computed closure and not a directory copy. They are
absent from both profiles.

## 8. Agent config closure

All 7 `config/agents/*.config.json` ship in both profiles — the runtime resolves
the agent id at runtime, so the selected agent's config must be present. Shipping
the small fixed set is a documented exception to the static scan.

## 9. Capability matrix

| Capability                                  | Full | Lite |
| ------------------------------------------- | :--: | :--: |
| Task lifecycle (`runtime.js`)               |  ✓   |  ✓   |
| Context (`context-engine.js`)               |  ✓   |  ✓   |
| Router (`route-task.js`)                    |  ✓   |  ✓   |
| Agent execution via `host-agent-adapter.js` |  ✓   |  ✓   |
| Verification + quality gates                |  ✓   |  ✓   |
| Rework                                      |  ✓   |  ✓   |
| Evidence cohort + integrity                 |  ✓   |  ✓   |
| Router decision trace                       |  ✓   |  ✓   |
| Execution bridge (`agent-executor.js`)      |  ✓   |  —   |
| Framework-level feedback                    |  ✓   |  —   |
| `/report-gap`                               |  ✓   |  —   |
| Benchmark / eval / audit / test tooling     |  —   |  —   |

## 10. Test results

`scripts/test/lite-host.test.js` — 6 tests, all passing:

| Test  | Locks                                                                                                                                                                                                        |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| L1    | full install unchanged: 66 scripts, all core + optional, bootstrap still advertises the bridge                                                                                                               |
| L2/L3 | lite install succeeds and contains exactly the 60 core files                                                                                                                                                 |
| L4/L5 | lite excludes every optional module and all tooling, and nothing left behind requires them                                                                                                                   |
| L6/L7 | lite config + agent-config closure complete; the closure is derived, not "copy all"                                                                                                                          |
| L8    | the lite lifecycle loads no framework-checkout module (`foreignModules = 0`) and the trace carries no checkout path                                                                                          |
| L9    | every `require` in every shipped lite script resolves                                                                                                                                                        |
| L10   | two lite installs produce identical file sets; the plan is reproducible                                                                                                                                      |
| L11   | the mandatory lifecycle runs end to end on a lite host: Task → Context → Router → Agent → Verification, `status PASS`, `verification PASS`, artifact repaired, decision trace + integrity + evidence written |

Re-run unchanged: `e2e-runtime-flow` 5/5, `host-layer` 13/13, Router Observability
5/5, Evidence Cohort 5/5, `npm test` 236/236.

## 11. Limitations

- Lite is verified with a deterministic stand-in agent, as the installed-host E2E
  is. A real Cline/Copilot host works through the same `host-agent-adapter.js`
  bridge; it was not re-run here for quota reasons.
- The CLI entrypoint's default (host-executed) mode stops at `IMPLEMENTATION_HANDOFF`
  in both profiles — the host agent performs the edit. Lite changes nothing about
  that contract; the lifecycle proof above uses the process-mode path.
- `plan().optional` is a report, not a second installable tree: there is no
  "install only feedback" mode.
- A lite host loses the `/report-gap` command and framework-level feedback export
  by construction. That is the trade, and it is opt-in.
- A fixture without git history cannot verify a task-path signal: `git status
  --short` collapses a fully untracked directory to `?? src/`. Real projects have
  commits, and the lite test commits its fixture for that reason.

## 12. Migration / usage

```bash
# existing hosts: nothing to do, full is still the default
node scripts/install-agent.js cline --cwd=.

# opt a project into the minimal runtime
node scripts/install-agent.js cline --cwd=. --mode=lite

# upgrade an existing lite host (re-running is deterministic and idempotent)
node scripts/install-agent.js cline --cwd=. --mode=lite
```

To go back: re-run the same command with `--mode=full`.

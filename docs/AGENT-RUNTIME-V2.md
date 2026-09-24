# Agent Runtime v2

FAIF v2.3 provided routing, context, verification, LLM judging, and bounded rework as separate tools. v2.4 adds the executable runtime contract that connects them.

## Runtime state machine

```text
IDLE
 ↓
ROUTING
 ↓
IMPLEMENTATION_HANDOFF
 ↓
IMPLEMENTING (host agent)
 ↓
VERIFYING
 ├─ deterministic FAIL → REWORKING → VERIFYING
 └─ deterministic PASS → JUDGE
                         ├─ PASS → DONE
                         └─ REWORK → REWORKING
```

`maxReworkAttempts` defaults to 3. A deterministic failure is authoritative. The LLM Judge cannot override it.

## Adapter integration

Each supported agent should treat `runtime/README.md` as the execution contract. The runtime CLI is agent-agnostic so adapters do not need to duplicate routing logic.

The runtime writes `.faif/runtime-state.json` and `.faif/runtime-events.jsonl` in the target project. These are operational artifacts and should normally be gitignored.

## Why this layer exists

Without the runtime, FAIF can be consulted by an agent but completion discipline depends on the agent remembering to run every stage. The runtime makes the quality loop explicit and machine-readable.

## v2.5 host integration

The v2.5 installer adds a compact native bootstrap to supported coding-agent hosts and
copies the executable runtime subset into the installed adapter. This makes the runtime
operationally visible to the host agent rather than leaving it as documentation only.

Supported native entrypoints:

- Claude Code: `CLAUDE.md`
- Codex: `AGENTS.md`
- Gemini CLI: `GEMINI.md`
- Cursor: `.cursor/rules/00-faif-runtime.mdc` (`alwaysApply: true`)
- Cline: `.cline/rules/00-faif-runtime.md`

The installer preserves existing Claude/Codex/Gemini instruction files by default.
If an entrypoint already exists, it reports that the FAIF bootstrap must be merged rather
than overwriting user instructions.

The installed runtime subset contains `runtime.js`, `context-engine.js`, `repo-intel.js`,
`route-task.js`, `verification.js`, `verification-judge.js`, `rework-loop.js`, and `memory.js`.

## Agent capability registry and health policy

Runtime may optionally load `config/agent-registry-v1.json`. The registry is descriptive and deterministic: it records agent IDs, capabilities, enablement and host-owned health status. A fallback candidate is eligible only when it is explicitly supplied by the host and its registry health satisfies `fallbackPolicy.statusesAllowed`.

FAIF does not discover, install, authenticate, or invent external agent commands. If no registry is present, the existing explicit fallback contract remains unchanged. Registry evidence is persisted in runtime state and the `runtime.agent-fallback` event.

## Runtime hardening: recovery, concurrency, and long-running agents

The runtime now protects execution with a host-owned lock at `.faif/runtime.lock`.
Only one active runtime execution may own a project at a time. A stale lock can be reclaimed
when its age exceeds `lockStaleMs` (default: 15 minutes). A live lock produces the deterministic
`RUNTIME_BUSY` error instead of allowing two runs to mutate the same project concurrently.

Runtime failures can be injected for deterministic failure-injection tests with
`injectFailure` or `FAIF_INJECT_FAILURE`. Supported checkpoints currently include `routing`
and `verification`. Injected failures are persisted as `RUNTIME_EXCEPTION` evidence and the
runtime lock is released.

Host implementation and rework commands have a bounded execution timeout. The default is
10 minutes and can be overridden with `agentTimeoutMs`. A timed-out implementation is recorded
with `status: TIMEOUT` and `timedOut: true`; it is never reported as a successful implementation.

These controls are intentionally host-owned: FAIF does not kill or restart an external agent
beyond the process timeout boundary and does not fabricate recovery results.

## Runtime recovery and evidence integrity

Runtime v2 persists an explicit `IMPLEMENTING` state before invoking the host agent. If the runtime process is interrupted during implementation, the persisted state and lock remain available for a controlled `--resume` run. Resume reuses the original `runId` and does not create a second execution identity.

Terminal runs also produce `.faif/runtime-integrity.json`. It contains SHA-256 hashes for the terminal `runtime-state.json` and `runtime-events.jsonl`. The manifest is invalidated whenever runtime state changes and is recreated only after terminal evidence has been written.

Check terminal evidence integrity with:

```bash
npm run runtime:integrity -- --project=./examples/crud --check
```

A failed integrity check must be treated as evidence corruption, not as a successful runtime result.

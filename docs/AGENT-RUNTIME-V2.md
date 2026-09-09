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

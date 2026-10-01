# FAIF Agent Runtime v2

The runtime is the executable integration layer between an AI coding agent and FAIF.

## Contract

`Task → Task Model → Repository Intelligence → Context Engine → Router → Persona/Skills → Implementation → Verification → Judge → Rework → Verification → Memory`

The host agent remains responsible for editing source code. FAIF is responsible for deterministic routing, context selection, verification, evidence, and bounded rework orchestration.

## Start a task

```bash
node scripts/runtime.js --project /path/to/project --task="Fix the login form"
```

This returns an **IMPLEMENTATION_HANDOFF** containing the route and selected context. The agent performs the implementation and then calls the runtime again with an implementation/rework bridge, or an adapter can automate both phases.

## Automated bridge

```bash
node scripts/runtime.js --project /path/to/project --task="Fix login form" \
  --implement-command="your-agent-command --task \"{task}\"" \
  --judge --max-attempts=3 \
  --rework-command="your-agent-command --rework \"{evidence}\""
```

The runtime never upgrades a deterministic `FAIL` to `PASS`. Rework is bounded by `maxReworkAttempts`.

## Agent adapter rule

The adapter must:

1. invoke routing/context before implementation;
2. expose the handoff to the agent;
3. require verification before declaring completion;
4. pass verification evidence to rework when a check fails;
5. never suppress a deterministic verification failure;
6. write only meaningful accepted outcomes to Memory.

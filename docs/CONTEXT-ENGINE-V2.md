# Context Engine v2

The Context Engine converts Repository Intelligence and the current task into a small, explainable context slice.

## Flow

```text
Task
 ↓
Task Model / Router
 ↓
Repository Intelligence
 ↓
Relevant project facts
 ↓
Task domain signals
 ↓
Minimal context slice
```

## Command

```bash
npm run context:engine -- "Fix the login form" --path src/features/login.tsx --json
```

## Design goals

- prefer verified facts;
- avoid loading unrelated domains;
- keep the selection explainable;
- preserve the v2 preferred 18k-token budget and 35k hard ceiling;
- allow project memory to influence routing without injecting all memory into context.

## Important distinction

`route-task.js` decides which FAIF knowledge is relevant.

`repo-intel.js` decides what is true about the project.

`context-engine.js` combines both into the minimum useful context slice.

This separation prevents generic framework knowledge from being mistaken for project facts.

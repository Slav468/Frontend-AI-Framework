# FAIF Impact + Risk Engine v2.7

## Purpose

v2.7 adds deterministic blast-radius and risk classification between implementation and verification. It does not edit source code.

## Impact Engine

`scripts/impact.js` builds a bounded local dependency graph from relative `import`, `export ... from` and `require()` references. It combines git working-tree changes
with transitive importers and classifies impact: `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`.

The engine is intentionally conservative and local: package-level dependencies, dynamic imports and runtime behavior are not inferred as facts.

```bash
npm run impact -- --json
```

## Risk Engine

`scripts/risk.js` combines task keywords, changed paths and impact evidence. Risk levels are `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`. Each level maps to a deterministic
validation profile.

```bash
node scripts/risk.js --task="fix authentication middleware" --files="src/auth/middleware.ts" --impact=HIGH --json
```

Critical examples include production configuration, migrations, secrets and encryption keys. High-risk examples include auth, routing, middleware, permissions and
payments.

## Runtime integration

Runtime v2 now records impact/risk evidence after implementation and before verification. Higher risk receives a larger default changed-file verification budget. The
handoff exposes the risk, impact and required validation profile to the host agent.

## Installer integration

The adapter installer copies `impact-v2.json` and `risk-v2.json` into the self-contained runtime config alongside the existing runtime/verification/routing/memory
configs.

## Limitations

The graph is static and local. Aliased imports, package consumers, generated dependency graphs and semantic runtime coupling require additional repository intelligence.
v2.7 therefore treats its output as evidence, not omniscient truth.

# FAIF v2 Routing

FAIF v2 keeps the existing knowledge catalog and introduces a deterministic routing layer for agent-facing execution.

## Why v2

The v1 catalog is healthy and fully reachable, but its runtime contract relies heavily on the model interpreting `triggers/INDEX.md`. That works, but it can activate too
much context when broad keywords overlap.

v2 therefore adds:

- task classification;
- trigger scoring;
- a three-trigger maximum;
- a soft 18k-token working budget with the existing 35k hard ceiling;
- primary/secondary domain selection;
- version-aware rule filtering;
- a compact frontend-developer profile;
- an executable `route-task` diagnostic.

## Runtime order

```text
User task
  ↓
Task classification
  ↓
Path evidence + phrase evidence + keyword evidence
  ↓
Trigger scoring
  ↓
Top 1–3 triggers
  ↓
Primary persona
  ↓
Version resolver
  ↓
Persona primary kit
  ↓
Task-specific extras
  ↓
Deduplication
  ↓
18k preferred / 35k hard budget
  ↓
Implementation
  ↓
Verification
```

## Evidence weights

- path match: strongest;
- exact multi-word phrase: strong;
- domain-specific keyword: medium;
- generic keyword: weak;
- trigger priority breaks close ties.

## Important semantic change

The existing v1 trigger files remain valid. v2 does not require rewriting the knowledge catalog. It adds an execution policy around the catalog so that an agent can make
a smaller, more deterministic selection.

## Memory integration

v2 also includes a lightweight project-memory layer. After task classification and before final context assembly, the router retrieves a small ranked set of relevant
memory records.

```text
Task
 ↓
Task Model
 ↓
Trigger routing
 ↓
Project memory retrieval
 ↓
Persona + Skills
 ↓
Context budget
```

Memory is deliberately file-based and auditable. The default retrieval is limited to eight records and uses scope, confidence and priority as ranking signals. Project
memory never automatically becomes global framework knowledge.

See `docs/MEMORY-V2.md` and `config/memory-v2.json` for the memory contract.

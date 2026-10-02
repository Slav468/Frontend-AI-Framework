# D6 — Context Quality Metrics

D6 adds deterministic, evidence-oriented measurements for the context selected by FAIF.

## Metrics

### 1. Size

Measures:

- number of resolvable context documents;
- estimated token count;
- preferred and hard token budgets;
- budget utilization;
- budget status.

### 2. Coverage

Measures whether task terms and explicit task-domain signals are represented in the selected context.

- `taskTermCoverage` = matched task terms / task terms;
- `signalCoverage` = covered task signals / detected task signals.

Coverage is diagnostic evidence, not a claim that the selected context is semantically complete.

### 3. Relevance

Each selected document receives a deterministic lexical overlap score against task terms. The aggregate is capped at `1` and is intended for comparing routing/context
changes, not for subjective quality grading.

### 4. Redundancy

Uses pairwise Jaccard similarity between token sets of selected context documents.

- `low`: `< 0.25`
- `medium`: `0.25–0.4499`
- `high`: `>= 0.45`

The metric identifies duplicated/overlapping context pressure; it does not automatically remove documents.

## Output

```text
Context Engine
  ↓
selected context
  ↓
D6 metrics
  ├─ size
  ├─ coverage
  ├─ relevance
  └─ redundancy
```

`context-engine.js --json` now includes `metrics` and the resolved `include` map. The standalone command is:

```bash
npm run context:metrics -- "Fix the login form validation" --path src/features/login.tsx --json
```

## Design constraints

- deterministic;
- no external dependencies;
- no subjective quality score;
- no automatic context deletion;
- metrics must remain reproducible from the same task and selected context.

## Relationship to D5

D5 explains **why** the router selected a route and context. D6 measures the resulting context slice so later benchmark work can compare routing/context decisions using
observable evidence.

## Runtime integration

D6 metrics are preserved by the Runtime state and handoff so context quality is observable at execution time, not only when `context-engine.js` is invoked directly. The
runtime also preserves the D5 `decisionTrace` alongside the resolved context metrics and emits both in the `runtime.routed` event.

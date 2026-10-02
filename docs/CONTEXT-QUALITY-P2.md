# P2 Context Intelligence

FAIF now treats context quality as an explicit, deterministic runtime signal.

## Thresholds

Configured in `config/context-quality-v1.json`:

- task-term coverage >= 0.50
- signal coverage >= 0.80
- relevance >= 0.15
- redundancy <= 0.45
- hard-budget utilization <= 1.0

A failed threshold produces `DEGRADED`; thresholds are diagnostic gates and do not silently rewrite routing decisions.

## Degradation detection

`context-quality.js` compares the current metrics with a previous snapshot when one is available. A change of at least `degradationDelta` (default `0.15`) in the wrong
direction is reported as degradation.

## Optimization

Optimization is bounded and deterministic. It can recommend reducing redundancy, increasing signal coverage/relevance, and trim skills when hard budget is exceeded. It
does not invent context and does not create a second router.

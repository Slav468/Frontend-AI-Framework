# Adaptive Validation + Evidence Quality v2.12

## Purpose

v2.12 closes the next learning boundary after the v2.11 Regression Registry. It measures
whether targeted validation profiles correlate with caught regressions and assigns a bounded
quality score to verification evidence.

The engine is advisory. It never weakens deterministic verification, silently changes project
rules, or promotes heuristics into global policy.

## Flow

```text
Verification + Self-Review + Judge
        ↓
Evidence Quality
        ↓
Adaptive Validation History
        ↓
Profile Statistics
   ├─ recommended profiles
   └─ low-yield profiles for review
        ↓
Runtime Handoff
```

## Evidence Quality

`scripts/evidence-quality.js` combines deterministic verification, self-review, task-signal,
optional judge evidence, targeted-profile outcomes, and recurrence into a bounded score from 0
to 1 with levels `HIGH`, `MEDIUM`, or `LOW`.

A deterministic `FAIL` remains authoritative regardless of score.

## Adaptive validation

`scripts/adaptive-validation.js` stores bounded observations in `.faif/adaptive-validation/`.
A profile becomes eligible for recommendation only after the configured minimum observations and
a sufficient catch rate. Low-yield profiles are surfaced for review instead of being silently
removed.

```bash
npm run adaptive:record -- --project=/path/to/project --profiles=forms --outcome=CAUGHT
npm run adaptive:validate -- --project=/path/to/project --profiles=forms,routing
npm run adaptive:validate:check -- --project=/path/to/project
```

## Runtime

The runtime now includes:

- adaptive recommended validation profiles;
- evidence-quality score and level;
- a bounded adaptive observation after each verification attempt.

Adaptive evidence is supplemental. Existing risk, impact, constraints, self-review, deterministic
verification, judge/rework, memory, and ADR precedence remain authoritative.

## Safety

- adaptive recommendations never bypass required validation;
- a single observation is insufficient for promotion;
- low-yield evidence triggers review, not automatic deletion;
- no source code is changed by the engine;
- no global rule is created automatically;
- historical evidence is bounded by configuration.

## Limitations

The current outcome model is intentionally conservative: it correlates profile presence with
verification outcomes and does not yet prove causal coverage of a regression. Profile-to-command
mapping still comes from the existing validation registry.

## Next migration boundary

The next boundary is **Validation Policy Learning + Regression Test Synthesis Evidence**:
use accepted project decisions and stable regression findings to select explicit validation policy
sets, measure false-positive/false-negative behavior, and record whether a targeted regression test
was added and subsequently prevented recurrence.

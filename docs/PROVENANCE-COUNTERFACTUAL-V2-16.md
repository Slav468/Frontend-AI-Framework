# FAIF v2.16 — Evidence Provenance + Counterfactual Validation Experiments

## Purpose

v2.16 separates **where evidence came from** from what the evidence appears to show. It adds explicit provenance records and controlled comparison records without
treating observational differences as causal effects.

## Provenance

Every evidence record has a provenance type and claim level. Derived/inferred claims require an explicit source identifier. This prevents a summary or model output from
silently becoming an unsupported fact.

Supported provenance types:

- `runtime-event`
- `verification`
- `self-review`
- `judge`
- `manual`
- `derived`

Claim levels:

- `observed`
- `associated`
- `inferred`
- `unresolved`

## Counterfactual validation records

An experiment record contains an experiment id, task identity, variant, selected profiles, outcome and optional source evidence. A comparison is only considered matched
when the explicit task identity matches across variants.

The engine reports:

- `OBSERVED_DIFFERENCE` when matched variants have different outcomes;
- `INCONCLUSIVE` when the pair is incomplete or task matching fails;
- `causalClaims: 0` by design.

This is an experiment/evidence substrate, not a causal inference engine.

## Example

```bash
npm run provenance:record -- --project=/path/to/project --provenance=verification --claim=observed \
  --source-id=runtime:1 --task="fix form validation" --event=runtime.verification \
  --subject=verification.status --value=PASS

npm run counterfactual:record -- --project=/path/to/project --experiment-id=form-01 --task="fix form validation" --variant=A --profiles=forms --outcome=FAIL
npm run counterfactual:record -- --project=/path/to/project --experiment-id=form-01 --task="fix form validation" --variant=B --profiles=forms,test --outcome=PASS
npm run counterfactual:compare -- --project=/path/to/project
```

## Safety contract

- No source-code mutation.
- No automatic policy promotion.
- No causal claim from observational evidence.
- Required validation gates remain immutable.

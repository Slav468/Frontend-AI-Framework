---
title: Validation Outcome Attribution + Test Effectiveness v2.14
status: active
---

# Validation Outcome Attribution + Test Effectiveness v2.14

## Purpose

v2.14 records explicit validation outcomes against stable fingerprints and measures regression-test effectiveness from observed evidence.

## Attribution

`CAUGHT`, `MISSED`, and `PASS` are observations. Each event requires a fingerprint so repeated evidence can be aggregated without pretending that temporal sequence proves
causality.

## Test effectiveness

A record may explicitly state `testAdded: true` and a subsequent `regressionOutcome` of `PREVENTED` or `REOCCURRED`. Effectiveness is reported only from those explicit
observations and remains `INSUFFICIENT_EVIDENCE` until the configured observation threshold is met.

## Safety

The engine never creates source tests, never silently marks a test as added, and never overrides deterministic verification.

## Commands

```bash
npm run attribution:build -- --project=/path/to/project
npm run attribution:record -- --project=/path/to/project --fingerprint=regression:form-1 --profiles=forms --outcome=CAUGHT
npm run attribution:validate -- --project=/path/to/project
npm run test-effectiveness -- --project=/path/to/project
npm run test-effectiveness:validate -- --project=/path/to/project
```

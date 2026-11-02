---
name: Build Debug
description: Diagnose build, bundle, and CI-only failures — env diff, lockfile, circular imports, and bundle evidence.
tags:
    - debugging
tier: core
---

# Build Debug

## Purpose

Find why the build, bundle, or CI gate fails: environment,
dependencies, circular imports, or config — proved by diffing
local against CI evidence.

## When To Use

- CI fails while local passes, or vice versa.
- Bundle error: circular import, missing export, or chunk load.
- A dependency bump breaks types, lint, or runtime.
- Build is green but output is broken or oversized.

## Process

Follow `skills/CONTRACT.md` — the canonical 8-step skill process
(Inspect → Conventions → Reuse → Design → Implement → States →
Validate → Review). Apply the build checkpoints below.

## Build triage

- Diff the environments first: node version, lockfile state,
  env vars, and CI cache — most local-versus-CI gaps live here.
- Reproduce minimally: clean install, then the failing command
  scoped to the suspect package or route.
- Bisect the change: dependency bump, config edit, or new import
  — `git bisect` against the reliable repro finds it fast.
- Inspect the bundle evidence: analyzer output, chunk graph, and
  the first failing module frame — not the last loader message.
- Check for genuinely stale layers before code: lockfile drift,
  cached `node_modules`, CI's old cache — one clean-install run
  separates "dependency bug" from "cache ghost" in minutes.

## Checkpoints (build)

- Env diff recorded before any config edit.
- Minimal repro scoped to one package, route, or command.
- Culprit commit or dependency named by bisect, not by guess.
- Gate re-run green plus a lockfile or config guard where due.
- Clean-install repro tried before blaming a dependency.

## Done-when

- Failing layer named with env and bundle evidence; fix keeps
  local and CI green; the guard pins the contract.

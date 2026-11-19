---
name: Analyze Project
description: Build a verified map of an unfamiliar codebase — stack, structure, conventions, entry points, gotchas — recorded into context files so the next task starts
warm.
tags:
  - architecture
tier: core
---

# Analyze Project

Turn "I don't know this repo" into a recorded, evidence-backed map: stack,
conventions, boundaries and known traps, saved where future tasks read first.

## When To Use

- First task in an unfamiliar repository.
- The project's `context/` files are empty, stale, or contradict the code.

## Method

1. **Facts over vibes**: derive everything from `package.json`, configs,
   directory structure and actual code — every fact marked
   `confirmed from: <path>`. Guesses are labeled `needs human`, never
   silently mixed into facts.
2. **Trace one vertical slice**: pick one feature and follow it end-to-end
   (route → component → hook → service → types). One slice teaches the real
   conventions better than listing every folder.
3. **Find the non-obvious rules**: where do types live? Who owns API calls?
   How are errors surfaced? Where do tests sit? Record answers even when the
   answer is "inconsistently, mostly X".
4. **Note the traps**: generated code, legacy zones to not touch, env
   requirements, build quirks. Traps unstated get rediscovered painfully.
5. **Graph declarative wiring when the project has it.** Repos that route
   through declarative includes (triggers, route tables, plugin configs —
   anything of the shape "config entry → file loaded") are best mapped as a
   graph, not prose: nodes per routed file with type and attributes, typed
   edges per include, emitted as machine-readable JSON plus a mermaid
   overview. A graph can be validated (dangling include = missing node) and
   diffed, which prose cannot. Reference implementation:
   `scripts/project-graph.js` in this repository.
6. **Record**: update `context/stack.md`, `context/decisions.md`
   (`/sync-context`). The output is the context files, not a chat answer.
7. **Date and re-check the map**: stamp each file with when it was
   verified and what it must not outlive (major upgrade, layer removal) —
   a stale context file that reads confident is worse than none, so the
   next reader knows what to re-confirm first.

## Checkpoints

- Stack, structure and conventions all carry `confirmed from:` provenance.
- One vertical slice traced and described.
- Traps/exceptions recorded separately from the happy-path conventions.
- Context files carry a verification date and named expiry conditions.

## Done-when

- A fresh task in this repo can start from `context/*.md` alone, and every
  claim in them is either code-confirmed or explicitly flagged.

# Lessons

Accumulated, **confirmed** lessons about working in this project: preferences,
gotchas and constraints that the code alone does not show.

Framework-level gaps do not belong here — report them (`/report-gap`), they are
routed to the framework for human review.

## Purpose

Record only what actually happened here, with its source, so the next session
does not rediscover it.

## Entry format

```text
- YYYY-MM-DD — <lesson, one line> — source: `user:` | `code:` | `evidence:`
```

Example of the _shape_ only — it is not a lesson of this project:

```text
- YYYY-MM-DD — <what was learned> — source: `evidence:` <where it was seen>
```

## Confirmed facts

_No lessons recorded yet. Leave this empty rather than filling it with
plausible-sounding guidance._

## Constraints

- A lesson needs a source: something the user said, something visible in the
  code, or a captured evidence trail. No source → not a lesson.
- Never import a lesson from another project, another host installation or the
  framework repository.
- One line per lesson; refine in place instead of adding a contradicting twin.
- Stack facts (which versions, which framework) live in `stack.md`.

## Unknowns

Open suspicions stay out of this file until they are confirmed.

## Update rules

1. Add a lesson when it is confirmed, not when it is suspected.
2. Remove or amend a lesson that later turns out to be wrong — keep history
   honest rather than contradictory.
3. A lesson that generalizes beyond this project is a framework candidate: raise
   it through `/report-gap`, do not promote it here.

## Referenced by

- Command: `/onboard`, `/review-code`
- Policy: `policies/context/context-truthfulness`

---

> Sourcing: `user:` (stated by the user), `code:` (visible in the repository),
> `evidence:` (a captured run). Nothing else qualifies.

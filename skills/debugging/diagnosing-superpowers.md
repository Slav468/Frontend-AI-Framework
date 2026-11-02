---
name: diagnosing-superpowers
description: Debugging and retrospective for development sessions — trace what went wrong, identify patterns, and prevent recurrence. Use for post-incident reviews and process improvement.
tier: extended
tags:
    - debugging
    - retrospective
    - post-incident
    - process-improvement
category: debugging
allowed-tools: [browser-use, cline]
composes: [rules/*/debugging.yml]
requires: [rules/*/general.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,css,scss,md,mdx}'
alwaysApply: false
anti-patterns:
    - 'Do NOT blame individuals — focus on process and systems.'
    - 'Do NOT skip the action items — insights without action are useless.'
    - 'Do NOT limit to technical causes — consider communication, planning, context issues.'
    - 'Do NOT forget to share findings with the broader team.'
examples:
    - label: 'Post-incident review'
      input: 'Production outage from bad deploy — what happened and how to prevent?'
      output: 'Root cause: missing env var in staging config. Action items: add env validation, add pre-deploy checklist, improve monitoring alerts'
---

# Diagnosing Superpowers

Debugging and retrospective for development sessions — trace what went wrong, identify patterns, and prevent recurrence. Use for post-incident reviews and process improvement.

## When To Use

- Post-incident reviews after production issues
- Retrospectives after difficult development sessions
- Pattern identification — recurring bugs or blockers
- Process improvement — what slowed us down and how to fix it

## When NOT To Use

- Active bug fixing (use `debugging/systematic-debugging.md`)
- Code review (use `quality/code-review.md`)
- Immediate incident response (fix first, diagnose after)

## Method

### Step 1: Establish the Timeline

Reconstruct what happened, in order:

- When did the issue first appear?
- What changed just before it appeared?
- Who was involved and what did they do?
- What was the impact (users affected, data lost, downtime)?
- When was it detected and how?

### Step 2: Identify Root Causes

Look beyond the immediate trigger:

- **Technical causes** — code bugs, config errors, dependency issues
- **Process causes** — missing review, skipped tests, unclear requirements
- **Communication causes** — misunderstood specs, missing context, assumptions
- **Resource causes** — time pressure, insufficient context, tool limitations

Ask "why" at least 5 times for each cause to get past symptoms.

### Step 3: Document the Findings

Write a blameless post-mortem:

- **Summary** — one paragraph on what happened and impact
- **Timeline** — key events with timestamps
- **Root cause** — the fundamental reason, not just the trigger
- **Contributing factors** — what made it worse or harder to detect
- **What went well** — what helped detect or mitigate
- **What went wrong** — what delayed detection or resolution

### Step 4: Define Action Items

Convert findings into concrete actions:

- **Immediate fixes** — address the current issue
- **Process changes** — prevent similar issues
- **Tooling improvements** — better detection or prevention
- **Documentation updates** — share learnings
- **Owner and due date** — each action item needs accountability

### Step 5: Share and Track

- Share findings with the broader team
- Track action items to completion
- Review at next retrospective to confirm actions were effective

## Output Format

```markdown
# Post-Incident Review: <Title>

**Date:** <YYYY-MM-DD>
**Severity:** <critical|major|minor>
**Impact:** <users affected, data lost, downtime>

## Summary

<One paragraph>

## Timeline

- <time> — <event>
- <time> — <event>

## Root Cause

<The fundamental reason>

## Contributing Factors

- <factor 1>
- <factor 2>

## What Went Well

- <positive 1>
- <positive 2>

## What Went Wrong

- <negative 1>
- <negative 2>

## Action Items

- [ ] <action 1> — <owner>, <due date>
- [ ] <action 2> — <owner>, <due date>
```

## Checkpoints

- [ ] Timeline reconstructed with all key events
- [ ] Root cause identified (not just symptoms)
- [ ] Contributing factors documented
- [ ] Blameless — no individual blame, focus on systems
- [ ] Action items defined with owners and due dates
- [ ] Findings shared with the team

## Done-when

- Post-incident review document is complete
- Root cause is clearly identified
- Action items have owners and due dates
- Team has been briefed on findings
- Progress on action items is being tracked

## See also

- `debugging/systematic-debugging.md` — 4-phase bug fixing
- `debugging/root-cause-analysis.md` — root cause techniques
- `quality/code-review.md` — preventing issues through review
- `quality/consistency-review.md` — pattern identification across codebase

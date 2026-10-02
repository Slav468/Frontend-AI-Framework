# FAIF v2.10 — Decision + Regression Learning Loop

## Purpose

v2.10 closes the loop between implementation evidence and project memory without
turning every failure or statistical observation into a rule.

```text
Task
  ↓
Implementation
  ↓
Verification + Self-Review
  ↓
Learning Loop
  ↓
Candidate
  ├── history
  ├── known-issue
  ├── lesson / regression
  └── decision / constraint candidate
       ↓
  recurrence + evidence + approval
       ↓
Project Memory / ADR
```

## Promotion policy

| Candidate   | Default             | Promotion                   |
| ----------- | ------------------- | --------------------------- |
| history     | automatic           | historical evidence only    |
| known-issue | automatic candidate | project-specific evidence   |
| lesson      | candidate           | high-confidence or approved |
| regression  | candidate lesson    | recurring or approved       |
| decision    | candidate           | explicit `--approve`        |
| constraint  | candidate           | explicit `--approve`        |
| global rule | never automatic     | explicit human decision     |

A single failure must not become a global rule. Recurrence is evidence, not
permission: architectural decisions and project constraints still require approval.

## Runtime integration

After verification and Self-Review, runtime may produce bounded learning evidence.
The learning layer is observational and does not edit source code.

## Commands

```bash
npm run learning:analyze -- --task="fix dropdown" --project=/path/to/project --save
npm run learning:validate -- --project=/path/to/project
npm run learning:capture -- --project=/path/to/project --approve /path/to/candidate.md
```

## Safety boundaries

- User instructions outrank learned candidates.
- Accepted project constraints and ADRs outrank statistical observations.
- No candidate changes source code.
- Decisions and constraints cannot be promoted without explicit approval.
- Evidence is bounded to avoid unbounded memory growth.
- Learning records are project-scoped by default.

## Next migration boundary

v2.11 should add a formal **regression registry + decision reconciliation layer**:
connect accepted decisions to ADR indexes, detect conflicting candidates, and use
recurring regression evidence to select targeted validation profiles.

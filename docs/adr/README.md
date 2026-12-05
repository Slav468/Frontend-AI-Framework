# Architectural Decision Records

A log of the architectural decisions made in this project, following the
[ADR (Architectural Decision Records)](https://adr.github.io/) format.

## Status Legend

| Status     | Meaning                         |
| ---------- | ------------------------------- |
| Proposed   | Under review, not yet accepted. |
| Accepted   | Approved and in effect.         |
| Deprecated | Obsolete, kept for history.     |
| Superseded | Replaced by another ADR.        |

## Index

| #   | Title                                                       | Status   |
| --- | ----------------------------------------------------------- | -------- |
| 001 | [Canonical frontend stack](001-canonical-frontend-stack.md) | Accepted |
| 003 | [Stage removal — keep-or-remove](003-stage-removal-keep-or-remove.md) | Accepted |

Number 002 is retired: `002-help.md` was a stray copy of the template, not a
decision, and was removed. Numbers are not reused — `npm run adr` continues
from the highest number present.

## Usage

### Creating a new ADR

```bash
npm run adr "ADR title here"
```

This will create a new file in `docs/adr/` using the template and the next
available number.

### Template

All ADRs are created from [template.md](template.md).

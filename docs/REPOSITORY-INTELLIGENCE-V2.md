# Repository Intelligence v2

Repository Intelligence is the grounding layer between a user task and FAIF routing.

## Purpose

The agent should inspect the real project before choosing framework rules or conventions.
It must prefer verified repository facts over generic assumptions.

## Command

```bash
npm run repo-intel -- /path/to/project --json
```

To persist a machine-readable snapshot:

```bash
npm run repo-intel -- /path/to/project --write
```

This writes:

```text
.faif/repository-intelligence.json
```

## Detected facts

- framework and version;
- TypeScript and strict mode;
- path aliases;
- package manager;
- styling technologies;
- state-management libraries;
- testing tools;
- routing model;
- architecture signals;
- file-naming distribution;
- lint/format/style tooling;
- quality scripts;
- dependency inventory.

## Grounding rules

1. Detection is evidence-based.
2. Unknown facts remain unknown.
3. A naming sample is an observation, not an absolute project rule.
4. Project-specific memory and accepted ADRs outrank generic framework preferences.
5. Repository Intelligence does not modify source code.
6. Re-run it when dependencies or architecture change materially.

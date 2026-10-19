# Dependency Management Rules

How to handle third-party packages and internal dependencies.

## Adding Dependencies

- Ask before adding a new package — check if the standard library or an existing dependency already covers the need.
- Prefer small, well-maintained, widely-used packages over ones with low download counts or no recent updates.
- Check bundle-size impact for anything added to a frontend bundle.

## Internal Dependency Direction

- Shared/low-level modules must never import from feature-specific/high-level modules.
- Avoid circular imports — if two modules need each other, extract the shared part into a third module (full rationale: `rules/architecture/modularity.md`).

## Version Hygiene

- Pin exact versions for anything security-sensitive; use caret ranges for the rest, matching project convention.
- Don't upgrade major versions of dependencies as a side effect of an unrelated task.

# Workflow: Project Bootstrap

Run when starting a brand-new project from scratch.

## Steps

- Confirm the stack with the developer if not already specified (React/Next/TS vs. plain HTML/CSS/JS, see product’s `docs/foundation/VERSIONING.md` defaults).
- Scaffold using the framework's official CLI (e.g. `create-next-app`) rather than hand-assembling boilerplate.
- Set up linting, formatting, and a basic test runner before writing feature code.
- Establish the folder structure per `rules/architecture/folder-structure.md`.
- Commit the initial scaffold as a clean baseline before adding features.

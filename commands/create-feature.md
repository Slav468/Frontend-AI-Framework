# /create-feature

Implement a new feature end-to-end, using the feature-development workflow.

## Behavior

1. Run the **feature workflow**: `workflows/development/feature-development.md`.
2. Apply the **feature trigger** / architecture context:
   - rules: `rules/architecture/*`, `rules/frontend/*`
   - context: `context/architecture.md`, `context/folder-structure.md`
3. Use the feature skill: `skills/architecture/create-feature.md`.
4. Scope: Understand → Inspect → Plan → Execute → Validate → Review → Report.
5. Keep the diff scoped; reuse project conventions; no unrelated refactors.
6. Apply policies (security, dependency, production) and validation gate.

## Activated by

- `/create-feature` command
- Trigger: `architecture` (folder/feature contexts), future `features.yaml`

## Resources

- Workflow: `workflows/development/feature-development.md`
- Skills: `architecture/create-feature.md`, `shared-code-review.md`
- Policies: `policies/architecture/*`, `policies/dependencies/*`
- Context: `context/architecture.md`, `context/folder-structure.md`

## Done-when

- Feature works end-to-end, follows project architecture, validated, scoped diff.

---

> This is an example of the canonical command expansion pattern.

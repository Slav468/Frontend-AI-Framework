# Dependency Context

Auto-detected from `package.json` (run `node scripts/detect-context.js` to refresh):

Auto-detected from `package.json` (run `node scripts/detect-context.js` to refresh):

Document important dependencies, their purpose and project-specific constraints.

## Fill-in template

- **Key deps** — table: package / version / purpose.
- **Do not add** — new icon packs, CSS frameworks, duplicate utility libs
  (see `policies/dependencies/dependency-policy.md`).
- **Constraints** — versions pinned, licenses, security, bundle.
- **Process** — add a dependency only when the benefit is clear and approved.

## Referenced by

- Command: `/analyze-project`
- Policy: `policies/dependencies/*`

---

> Sourcing: `package.json` (deps + purpose); versions confirmed from lockfile;
> missing purpose → `needs human`.

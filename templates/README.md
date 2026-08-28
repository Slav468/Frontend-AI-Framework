# Templates

Reusable starting structures for Skills and Playbooks. Adapt them to the project's
existing architecture rather than treating them as rigid requirements.

## Layout

- React patterns live under `templates/react/` (component, hook, context, form,
  modal, table); API under `templates/api/`; Next.js under `templates/nextjs/`;
  testing under `templates/testing/`; TypeScript under `templates/typescript/`;
  UI primitives under `templates/ui/`; SCSS under `templates/scss/`.
- Root-level files (`dropdown`, `feature`, `next-page`, `provider`, `test`, …)
  are generic, stack-agnostic scaffolds.

## Usage

- A template is a starting point: rename the demo symbols, match project
  conventions, and wire to the real domain types.
- Prefer the subfolder-scoped template when one exists for your stack.

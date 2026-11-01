---

tier: extended
description: A skill for shadcn migrate radix to base.
name: Shadcn Migrate Radix To Base
---
-

# Shadcn Migrate Radix to Base

## Purpose

Migrate shadcn wrappers, hand-rolled Radix compositions, and their consumers to `@base-ui/react`, keeping the project buildable at every step. Handles single components
("migrate accordion") and whole projects.

## When To Use

- Migrating from Radix UI to Base UI
- Switching a shadcn project's base library from radix to base
- Converting individual Radix components to Base UI equivalents
- Whole-project migration from Radix to Base

## Preflight (always)

1. Run `npx shadcn@latest info --json` (or the project's package runner) — gives current base, style, Tailwind version, aliases, installed components, and package
   manager. Trust it over inference.
2. Detect the package manager (from `packageManager` field or lockfile) and use it for every install. Never leave a stale lockfile.
3. Require a clean git tree; work on a branch; one commit per component.
4. Run a baseline typecheck/build BEFORE touching dependencies so pre-existing failures are never attributed to you.
5. Install `@base-ui/react` alongside Radix. Radix packages are removed only after the LAST component is migrated (both can coexist).

## Strategy

**Golden pair via the CLI (preferred):** If the project is shadcn with a known style (`radix-<style>`), the shadcn CLI is the golden-pair executor:

1. Classify each UI wrapper first — diff the user's file against its stock origin using the components.json style verbatim.
2. **Whole-project mode**: flip `components.json` style `radix-<style>` → `base-<style>` now.
3. **Progressive mode**: do NOT flip yet; fetch base variants directly by URL instead.
4. **Pristine wrappers, whole-project mode**: `shadcn add <component> --overwrite` delivers the base variant. Never bulk `--all --overwrite`.
5. **Customized wrappers**: fetch the base variant and replay the user's diff onto it (their customizations must survive).
6. **Mandatory leftover sweep** on every file: `grep -n "radix-ui\|@radix-ui\|IconPlaceholder"`. A clean merge is NOT proof of a clean file.

**Consumer/app code:** hand-migrate against the reference prop mappings. Write the migrated version to `<component>-base.tsx` (original untouched), typecheck, repoint
consumers one at a time, typecheck each. When no consumer imports the original: delete it, rename `-base` → original, flip imports back, final check, commit.

**Hard rules:**

- Never touch non-Radix libraries or their wrappers (cmdk, vaul, sonner, input-otp, react-day-picker, recharts). Report them as intentionally untouched.
- No Base UI counterpart: AspectRatio → CSS `aspect-ratio` div; Label → native `<label>`; VisuallyHidden → `sr-only`; Direction → Direction Provider (`direction` prop,
  not `dir`).
- `button.tsx` migrates to the real `@base-ui/react/button` primitive, never a hand-rolled `useRender` wrapper.
- Behavior deltas are FLAGGED, never silently patched (tabs manual activation, menu items not closing on click, nav-menu 50ms delay).
- Honest reporting: skipped/reverted files are listed as flagged, never as migrated.

## Checkpoints

- Preflight completed (shadcn info, package manager detected, clean git tree, baseline run)
- `@base-ui/react` installed alongside Radix (Radix removed only after last component migrated)
- Each component migrated individually, not bulk
- Leftover Radix imports scanned and cleaned per file
- Consumers repointed one at a time with typecheck after each
- Behavior deltas flagged, not silently patched

## Done-when

- All requested components migrated from Radix to Base UI
- Project builds and typechecks after migration
- Radix dependencies removed (if whole-project migration)
- Migration report written per component in `.migration/<component>.md`

## See also

- `skills/ui/shadcn-blocks.md` — Reusing shadcn/ui blocks
- `skills/architecture/migration-plan.md` — Migration planning
- `skills/architecture/improve-codebase-architecture.md` — Architecture improvement

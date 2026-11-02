---
name: Folder Structure Review
description: Audit where code lives vs what it does — misnamed/misplaced files, orphan files, structure drift between features — and propose the minimal re-sorting.
tags:
    - architecture
tier: core
---

# Folder Structure Review

Check that the directory tree still tells the truth: a file's location
predicts its role, sibling features look alike, and nothing lives where
nobody looks for it.

## When To Use

- The repo grew fast and "where does X go?" has no confident answer.
- Onboarding friction: new files land in arbitrary folders.

## What to check

- **Role vs location**: components in a `hooks/` folder, types scattered
  next to nothing, services under `utils/` — each mismatch is a finding with
  the file's real role as evidence.
- **Feature symmetry**: features sharing a pattern should share a shape.
  `feature-a/{components,hooks,api}` next to `feature-b/flat-everything`
  means one of them is lying.
- **Orphans and graveyards**: files imported by nothing, `utils/` containing
  one dead function, `components/common/` that nothing common uses.
- **Depth and escape hatches**: `../../../` imports crossing feature walls
  (`rules/architecture/folder-structure.md`); barrels re-exporting entire
  trees for no consumer.
- **Naming signals**: `helpers/`, `misc/`, `new/`, `old/`, `temp/` — folders
  named after the absence of a decision.
- **Boundary of generated/virtual code**: build output, generated types
  and vendored snippets audited separately — a "misplaced" generated file
  is a config finding, not a move target.

## Report format

- For each finding: file → current place → actual role → proposed place, and
  whether moving it is mechanical (rename/move, imports update) or needs
  interface changes.

## Checkpoints

- Findings are specific (file-level), with a target location per file.
- Proposed moves preserve behavior (imports only) and are batched into a
  mechanical, reviewable change.
- Generated/virtual files flagged as config issues, never as move targets.

## Done-when

- A concrete move list exists (or was applied), the tree is re-audited as
  consistent, and no finding is "vibes".

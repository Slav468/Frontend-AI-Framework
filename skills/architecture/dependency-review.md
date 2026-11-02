---
name: Dependency Review
description: Audit what the change pulls in — new packages, deep imports, version drift, dead dependencies — before they harden into architecture.
tier: core
tags:
    - architecture
---

# Dependency Review

Every new import is a long-term commitment. Review the dependency surface of
a changeset or module before it becomes load-bearing.

## When To Use

- A PR adds packages or imports across module/package boundaries.
- Bundle size, install weight or "who depends on whom" questions arise.

## What to check

- **Necessity**: does the codebase already solve this? One utility function
  doesn't justify a library; check `shared/`/utils first. A 3-line helper
  beats a 40-dependency transitive tree.
- **Weight and health**: bundle impact (tree-shakeable? ESM?), last publish,
  open issues, install size. A library unmaintained for 2+ years is a finding,
  not a style preference.
- **Import hygiene**: deep imports (`pkg/dist/esm/sub/module`) bypass the
  package's public API and break on upgrades; barrel imports that defeat
  tree-shaking; side-effectful module-level setup.
- **Direction**: does the import create a cycle or invert the intended
  layering (`rules/architecture/dependencies.md`)? `madge`/`dpdm` if present,
  otherwise trace manually.
- **Version drift**: same library at two versions across workspaces; peer
  dep conflicts; duplicated functionality (two date libs, two state libs).
- **Supply chain**: lockfile diff reviewed like code (new transitive deps
  named, not just "lock updated"); `postinstall` scripts and new binaries
  flagged; `npm audit`/manager audit run on additions. Unpinned ranges on
  a 0.x dependency are a finding.
- **Ghost and dead weight**: undeclared-but-imported deps break clean
  installs (`knip` catches them); declared-but-unused deps ship audit
  surface for nothing (`depcheck`). Both directions checked on PRs that
  touch imports.

## Checkpoints

- New packages justified vs existing alternatives, with size/health noted.
- No deep imports or layering violations; no version drift introduced.

## Done-when

- The dependency delta of the change is listed (added/removed + why), and
  anything removed is actually gone from package.json and lockfile.

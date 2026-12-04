---
name: Build Tooling
description: Frontend build pipelines — Vite/webpack/Rollup choice, dev-server and production build config, transpilation targets and chunk strategy.
tier: extended
tags:
  - javascript
  - optimization
---

# Build Tooling

The build pipeline is infrastructure, not magic: the tool choice, dev-server
behavior and production chunking are decisions with measurable consequences.

## When To Use

- Setting up or debugging a build (slow dev server, broken production build,
  huge chunks, transpilation issues), or choosing a bundler for a new project.

## Tool choice

- **Vite** — the default for new apps: native ESM dev server (no bundling in
  dev, instant HMR), Rollup-based production build. First choice unless the
  project has webpack-specific needs.
- **webpack** — legacy/large codebases, complex custom loader pipelines,
  Module Federation. Configure deliberately; do not cargo-cult a 500-line
  config.
- **Rollup** — libraries (ESM output, tree-shaking-friendly, no app
  boilerplate). Pair with `tsc --emitDeclarationOnly` for types.
- **esbuild/swc** — transpilation engines under modern tools; when a
  transformation is slow, check whether the tool exposes an esbuild/swc
  switch before adding a Babel stage.

## The config that matters

- **Dev vs prod parity**: dev is unbundled ESM (Vite) — code that works in dev
  can still break in the Rollup production build (bare imports, CJS
  interop, dynamic import globbing). Always build + preview before shipping.
- **Transpile targets**: set explicit `build.target` / browserslist —
  transpiling to ES5 "just in case" doubles bundle size and kills perf
  (`skills/optimization/browser-targets` discipline; check the project
  matrix).
- **Dependencies vs source**: `optimizeDeps.include` (Vite) for CJS deps that
  break ESM dev; `external`/`peerDependencies` for libraries — a library that
  bundles React is a bug.
- **Env modes**: build-time `import.meta.env.*` is inlined — never put
  secrets there (`skills/security/secure-session`).

## Chunk strategy

- Single entry ⇒ one huge chunk. Use route-based dynamic `import()` as the
  primary split; vendor/manual chunks only for genuinely parallel-loaded
  heavy deps (charts, editors) — premature manualChunks creates waterfall
  requests (`skills/optimization/code-splitting` owns the policy).
- Watch the build output: Vite prints chunk sizes with gzip — treat a >200KB
  (gzip) non-route chunk as a review flag; find what leaked in with
  `rollup-plugin-visualizer`/webpack-bundle-analyzer
  (`skills/optimization/bundle-analysis`).

## Rules

- Lockfiles and exact build tool majors are committed; a "works locally"
  build that fails in CI is a version pinning bug, fix the pin.
- Every custom loader/plugin gets a comment stating what it rewrites and why
  — undocumented transforms outlive their authors.
- Build reproducibility: no absolute paths, no machine-specific env in
  config; CI build = local build (`npm run build` clean on a fresh clone).

## Checkpoints

- Tool choice justified (Vite default / webpack for legacy / Rollup for libs).
- Production build + preview verified, not just the dev server.
- Chunk sizes reviewed; splits are route-driven, not vanity manualChunks.
- No secrets in build-time env; targets explicit.

## Done-when

- The pipeline builds reproducibly in CI, dev/prod parity verified, chunking
  matches the route map, and the bundler choice is documented where the next
  agent will find it.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.

# FAIF v2.8 — Convention Miner + Dependency Intelligence

## Purpose

v2.8 adds deterministic repository evidence for two things that materially affect implementation quality:

1. the conventions actually present in the project;
2. the dependency versions actually declared/resolved by the project.

The engines produce evidence, not invented rules. Host agents should treat high-confidence mined conventions as project guidance, while ambiguous signals require inspection.

## Convention Miner

Entrypoint:

```bash
npm run conventions
npm run conventions:json
node scripts/conventions.js /path/to/project --write --json
```

The miner currently observes:

- file naming distributions;
- hook naming (`useX`);
- test/spec suffixes;
- named vs default export usage;
- CSS Modules/style-file signals;
- TypeScript/component file counts;
- relative vs package import distribution;
- dominant source-directory signals.

Each convention includes confidence and evidence samples where appropriate.

## Dependency Intelligence

Entrypoint:

```bash
npm run dependencies:intel
npm run dependencies:json
node scripts/dependency-intel.js /path/to/project --write --json
```

The engine combines `package.json` declarations with supported lockfile evidence. npm lockfiles are resolved precisely for package entries; pnpm/yarn/bun parsing is deliberately conservative where lockfile formats are more complex.

Tracked framework/tooling packages include React, Next.js, Vite, TypeScript, ESLint, Tailwind, Sass, TanStack Query, Zustand and React Router.

The engine also emits compatibility signals, including explicit review evidence when React 19 is paired with an older Next.js major.

## Runtime integration

Repository Intelligence now embeds both reports. Context Engine exposes them as selected context when relevant. Runtime handoff includes:

```text
Conventions: ...
Dependency compatibility: ...
```

The host agent must still inspect the actual project before making architectural or compatibility-sensitive changes.

## Compatibility

- v1 knowledge catalog is untouched.
- v2 routing, memory, repository intelligence, context engine, verification, judge/rework and execution contracts remain supported.
- package version intentionally remains `1.4.9`.
- v2.8 does not automatically rewrite project files or dependency manifests.

## Limitations

Convention mining is statistical and bounded; it cannot prove intent. Dependency intelligence reports evidence from manifests and supported lockfiles but does not replace package-manager installation or a full peer-dependency solver.

## Next boundary

The next useful layer is to make mined conventions and dependency evidence actively constrain implementation/review decisions, while keeping the evidence deterministic and auditable.

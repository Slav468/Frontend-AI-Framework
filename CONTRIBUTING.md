# Contributing

This repository is the framework itself: agent-agnostic knowledge layers plus a
zero-dependency validation toolchain. The rules below keep the content
consistent and every gate green.

## Ground rules

1. Keep reusable knowledge agent-agnostic.
2. Put agent-specific behavior in `adapters/`.
3. Avoid duplication — extend or reference existing content instead of copying.
4. Use lowercase kebab-case filenames.
5. Keep each document focused on one responsibility.
6. Update the changelog for meaningful changes (see "Versioning & releases").
7. Write each document in one language only — do not mix Russian and English in
   the same file. Indicate the language in the heading, e.g. `# Title (EN)` or
   `# Заголовок (RU)`. See docs/LANGUAGE-INDEX.md for the language index.

## Where a change belongs

| Path                                                              | Contents                                                                                                                                   | Notable gates                                   |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------- |
| `rules/`, `standards/`                                            | always-on guidance and verifiable quality bars                                                                                             | markdownlint + simcheck                         |
| `skills/`                                                         | capability deltas over `skills/CONTRACT.md`                                                                                                | simcheck + coverage (orphans, token budget)     |
| `workflows/`, `playbooks/`                                        | canonical processes and end-to-end scenarios                                                                                               | markdownlint + simcheck                         |
| `personas/`, `commands/`                                          | reviewer lenses and `/`-style entry points                                                                                                 | refscheck + routing tests                       |
| `triggers/`                                                       | routing: `match` → token-budgeted `include` set                                                                                            | yamlcheck + refscheck                           |
| `policies/`, `context/`                                           | non-negotiable constraints; project facts                                                                                                  | markdownlint + simcheck                         |
| `templates/`, `snippets/`, `checklists/`, `examples/`, `prompts/` | scaffolding and support layers                                                                                                             | count + simcheck                                |
| `adapters/`                                                       | platform bridges (cline, claude, cursor, codex, gemini)                                                                                    | contract tests (`npm test`)                     |
| `docs/`                                                           | authoring guides, ADRs, foundation docs, evals                                                                                             | markdownlint + linkcheck (release gate)         |
| root files                                                        | `README.md`, `USAGE.md` / `USAGE.en.md`, `CHANGELOG.md`, `MANIFEST.json`, `package.json`                                                   | `npm run health` (version drift, manifest sync) |
| `config/`                                                         | configuration files: `*-v1.json` (baseline contract), `*-v2.json` (extended intelligence layer), `layers.yaml`, `technology-baseline.json` | health + count sync                             |
| `scripts/`                                                        | zero-dependency validators and generators                                                                                                  | stylecheck (release gate) + `npm test`          |

Layer counts in README's "Layer inventory" are generated — never edit them by
hand, run `npm run manifest` (`scripts/count.js`).

## Adding a skill

A skill that only exists in `skills/` is dead weight: routing never selects it,
and nothing measures whether it helps. A new skill is accepted together with
both of these, in the same change:

1. **A trigger that can fire it** — a `triggers/*.yaml` match (or an existing
   trigger's include set) that actually routes a realistic task to the skill.
2. **A way to know it works** — an eval scenario under `docs/evals/` that
   exercises the skill, or a `npm run report-gap` entry stating why no eval is
   written yet (and what scenario would look like).

A skill without either lands as unproven weight; the PR is asked to add the
missing piece or the reason it cannot yet.

## Branches

`main` is not a working branch: never commit a feature, a fix or a refactor
directly to it. Cut a branch first, named for what it delivers — `feat/…` for a
feature, `fix/…` for a bug, in kebab-case — and merge through a pull request.

```bash
git checkout -b feat/policy-index
git checkout -b fix/feedback-duplicate-resurrection
```

The branch name is the first line of the change's description, so it carries
the intent rather than a ticket number or a date: in a branch list,
`fix/feedback-duplicate-resurrection` explains itself and `fix/stuff` does not.
Prefer the issue or gap id when the change has one.

The commit history is the argument for the change, so a branch carries logical
commits and the PR body states what was needed and what was verified.

The default branch is `main`. A host still carrying git's `master` is renamed
rather than left alongside: git has defaulted to `main` since 2.28, and two
default branches is one too many.

## Before you commit

Run the gates yourself; CI re-runs all of them on every push and PR:

```bash
npm ci                # root devDependencies: markdownlint, ESLint, Stylelint, Prettier
npm run manifest      # resync MANIFEST.json + README layer-inventory counts
npm run validate      # content, format and consistency gates (package.json "validate")
npm run validate:fast # release gate: adds linkcheck, stylecheck, coverage, evals, count
npm test              # test set 1: scripts/test/modules/ (fixtures + real-repo invariants)
npm run test:integration # test set 2: suites directly under scripts/test/ (adapters, E2E)
npm run health        # npm-script refs, version drift, release drift, manifest sync, tag drift
```

The scripts themselves need no dependency, but `validate` shells out to the
linters above, so a fresh clone installs them once before the first gate run.

### Manual and diagnostic entry points

The gate block is the whole truth; these are the pieces you reach for when one of
them fails, or when you need the same check in isolation.

| Command                       | Use when                                                    |
| ----------------------------- | ----------------------------------------------------------- |
| `npm run lint:eslint`         | one linter failed and you want its own output               |
| `npm run lint:stylelint`      | the same, for the SCSS side                                 |
| `npm run lint:fix`            | apply `eslint --fix` / `stylelint --fix`                    |
| `npm run format:fix`          | apply the Prettier writes                                   |
| `npm run format:check`        | Prettier alone — it is also part of `npm run validate`      |
| `npm run consistency`         | the ESLint/Stylelint/Prettier config invariants alone       |
| `npm run evals:staleness`     | eval freshness alone — the first sub-gate of `evals:ci`     |
| `npm run manifest -- --check` | counts in sync, without rewriting `MANIFEST.json`           |
| `npm run resources:check`     | resource limits from `config/resource-limits-v1.json`       |
| `npm run health -- --quick`   | health without the manifest-sync sub-check, while iterating |

Everything else is the runtime's manual surface (`runtime*`, `agent:*`,
`context:*`, and the `*:json` twins). Each is a thin alias over one documented
script in `scripts/`, `package.json` holds no script whose target file is missing
(`npm run health` checks that), and `npm run faif -- <command>` exposes the same
surface without `npm link`.

When you touched anything under `scripts/`, run `node scripts/stylecheck.js
--fix` first — it normalizes trailing whitespace, line endings, the final
newline and BOM in place (tabs and mixed require quotes stay report-only).

The same gate ships as a git hook. Activate it once per clone:

```bash
git config core.hooksPath .githooks
chmod +x .githooks/pre-commit   # macOS/Linux only
```

Every commit then runs the full uncached release gate (`validate-parallel.js
--check` — the same validator set as `npm run validate`, no cache) and prints
the rules in play for the changed files. A failing gate blocks the commit.
`npm run validate:fast` is the same gate with a content-hashed cache for
local iteration.

Both test sets are mandatory. `npm test` reads `scripts/test/modules/`
only; the suites directly under `scripts/test/` (adapter installation,
installed-host E2E, rework lifecycle, benchmark harness) run only through
`npm run test:integration`. Neither file named "real-agent" calls an agent.

Beyond the local gates, CI additionally enforces `npm run evals:ci` (every
eval result must carry usable provenance — agent + commit — be fresher than
30 days behind the latest release, and score at or above the threshold),
`npm run test:integration`, `npm run health`, the `examples/` type-check and
tests on the CI Node version, and a MANIFEST-freshness diff.

Content-authoring recipes: [docs/AUTHORING.md](docs/AUTHORING.md). Test
pyramid: [docs/testing-strategy.md](docs/testing-strategy.md). Markdown
conventions: [docs/markdown-style.md](docs/markdown-style.md).

## Versioning & releases

`package.json` is the single source of truth for the framework version;
`MANIFEST.json`, the top `CHANGELOG.md` heading and the `vX.Y.Z` mentions in
README/USAGE are mirrors — `npm run health` fails on any drift.

1. Land work under an unreleased section of `CHANGELOG.md` — `## X.Y.Z
(unreleased)`, newest first, strictly descending, no duplicates.
   `npm run release -- --changelog Added` (also `Changed` | `Fixed` |
   `Removed` | `Breaking`) folds conventional commits since the last tag into
   that section.

2. `npm run release` stamps the date, bumps `package.json` to the section's
   version, syncs MANIFEST/README/USAGE, commits and tags `vX.Y.Z`.
3. The tag triggers `.github/workflows/release.yml`, which publishes the
   GitHub Release with the newest changelog section as its body.

Tag policy: never tag by hand. A `vX.Y.Z` tag placed on HEAD must equal the
`package.json` version — `npm run health` enforces this as `[tag-drift]`.
Published tags are never moved. If a tag was placed before the release
finished, complete the release properly, re-point the tag locally, sync it to
the remote explicitly, and document the correction in the changelog (see the
`v1.5.1` entry).

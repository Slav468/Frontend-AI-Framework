# Standards

Verifiable, measurement-backed quality standards. Each standard states concrete
requirements and a verification step so compliance is checkable (not vibes).

## Layer

One file per subdomain, consolidating the previous per-topic stubs:

| File                             | Covers                                             |
| -------------------------------- | -------------------------------------------------- |
| `accessibility/accessibility.md` | WCAG basics, semantics, keyboard, forms            |
| `architecture/architecture.md`   | modules, dependencies, scalability                 |
| `git/git.md`                     | commits, workflow, PR process                      |
| `javascript/javascript.md`       | style, async, errors                               |
| `nextjs/nextjs.md`               | router, rendering, fetching, caching, SEO defaults |
| `performance/performance.md`     | CWV, bundle, images, measurement                   |
| `react/react.md`                 | components, hooks, state, perf                     |
| `scss/scss.md`                   | tokens, architecture, responsive                   |
| `security/security.md`           | XSS, secrets, auth, supply chain                   |
| `seo/seo.md`                     | metadata, structured content, technical SEO        |
| `testing/testing.md`             | strategy, unit/UI/E2E, mocks                       |
| `typescript/typescript.md`       | strict types, contracts, unions                    |
| `ui/ui.md`                       | tokens, design system, figma, responsive           |

## Usage

- Standards are referenced by `triggers/*.yaml` and `commands/*.md`; load only
  the files for the task's domains.
- A standard is a gate: a change that fails its verification step is not done
  (`policies/behavior/verification-before-completion.md`).

## Contributing

Edit the relevant subdomain file; keep requirements concrete and the
verification executable (command or check). Update counts via `npm run manifest`.

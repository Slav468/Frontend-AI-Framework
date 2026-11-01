# Third Party Notices

This project includes software and materials from the following third-party sources. Each entry is labeled "TO VERIFY" — the license must be confirmed before public release.

## Sources

### 1. obra/superpowers

- **License**: TO VERIFY
- **Notes**: Original source of superpowers methodology
- **Modified**: Yes (conventions adapted to FAIF format)

### 2. coreyhaines31/marketingskills

- **License**: TO VERIFY
- **Notes**: Marketing skills collection
- **Modified**: Yes (reorganized for skills taxonomy)

### 3. anthropics/skills

- **License**: TO VERIFY
- **Notes**: Anthropic skills framework
- **Modified**: Yes (frontmatter restructured, tier assignments updated)

### 4. browser-use/browser-use

- **License**: TO VERIFY
- **Notes**: Browser automation utilities
- **Modified**: Yes (API paths adapted, tier assignments updated)

### 5. dietrichgebert/ponytail

- **License**: TO VERIFY
- **Notes**: Ponytail CSS-in-JS methodology
- **Modified**: Yes (conventions mapped to FAIF tiers)

### 6. shadcn-ui/ui

- **License**: TO VERIFY
- **Notes**: UI component library
- **Modified**: Yes (component names and workflows adapted)

## Convention Compliance

All modified skills now follow the canonical convention from:

- `templates/skill.md`
- `skills/CONTRACT.md`

**Frontmatter fields required:**

- `name`, `description`, `tier`, `tags`
- `allowed-tools`, `composes`, `requires`, `globs`
- `alwaysApply`, `anti-patterns`, `examples`

**Body sections:**

- `## Purpose`
- `## When To Use`
- `## Method` (or `## Procedure`/`## Strategy` where appropriate)
- `## Checkpoints`
- `## Done-when`
- `## See also`

## Quality Gates

All new and modified skills pass `npm run validate` with zero issues since the task that added these skills.

## Verification Status

| Source                        | License   | Status  |
| ----------------------------- | --------- | ------- |
| obra/superpowers              | TO VERIFY | Pending |
| coreyhaines31/marketingskills | TO VERIFY | Pending |
| anthropics/skills             | TO VERIFY | Pending |
| browser-use/browser-use       | TO VERIFY | Pending |
| dietrichgebert/ponytail       | TO VERIFY | Pending |
| shadcn-ui/ui                  | TO VERIFY | Pending |

All licenses must be verified before public release. No licenses were invented — each is marked "TO VERIFY" for confirmation.

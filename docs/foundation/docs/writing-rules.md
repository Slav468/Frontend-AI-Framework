# Writing Rules

Rules are persistent constraints. They should be stable, unambiguous and broadly applicable.

A rule should answer: what must or must not happen?

## Format

Rule files carry **no frontmatter** (unlike `skills/*` and `personas/*`) —
this is intentional and consistent across all of `rules/`, not an omission.
A rule is plain Markdown:

```md
# <Rule Name>

<one-line scope: what this rule covers>

## Process

- Concrete, checkable statements of what must/must not happen.

## Common Pitfalls

- The mistakes this rule exists to prevent, stated concretely.
```

Keep each bullet independently actionable — a reviewer or an agent should be
able to check it against a diff without reading the rest of the file for
context. Version-gated variants (e.g. behavior that differs between React 18
and 19) are separate files (`rules/frontend/react-18.md`,
`rules/frontend/react-19.md`), not `if/else` prose inside one file — see
`rules/general/tech-versions.md` for how the matching version is selected.

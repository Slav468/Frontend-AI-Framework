# /implement-figma

Implement a Figma design with responsive, accessibility and design-system checks.

## Behavior

1. Load **api/design** context + **ui trigger**: `skills/ui/figma-to-code` (if
   present) or `workflows/development/figma-implementation.md`.
2. Apply `standards/ui/*`, `policies/architecture/*`, a11y rules.
3. Match the spec: spacing, tokens, interaction states, responsive, pixel-perfect
   where relevant; keep behavior accessible.
4. Build smallest coherent slice; validate a11y + responsive + visual parity.
5. Report mapping (spec→code) and deviations.

## Resources

- `workflows/development/figma-implementation.md`, `skills/ui/figma-to-code`
- `skills/ui/frontend-design` (distinctive aesthetic, if no strict spec)
- `standards/ui/*`, `rules/ui/figma.md`
- Context: `context/design-system.md`

## Done-when

- Design implemented, tokens/spacing respected, a11y + responsive, scoped diff.

## Persona invocation

`figma-implementation-specialist` is **not auto-triggered** by routing. The
`/implement-figma` command is the explicit/manual invocation path and should
select this persona when available.

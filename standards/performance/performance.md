# Performance Standard

Verifiable performance requirements. Performance work is measurement-driven, not
speculative.

## Requirements

1. **Core Web Vitals budget.** LCP < 2.5 s, INP < 200 ms, CLS < 0.1 (p75 on
   representative hardware/network). Track in CI or at least before every release
   (`checklists/before-release.md`).
2. **Bundle.** Keep main-thread JS lean: code-split by route/feature, lazy-load
   below-the-fold and heavy third-party UI. Budgets (e.g. webpack/`size-limit`) are
   enforced in CI when configured.
3. **Images and fonts.** Serve correctly sized images (`srcset`/`next/image`),
   modern formats with fallback, explicit dimensions (no CLS), `loading="lazy"`
   outside LCP. Self-hosted fonts: `display=swap`, preload LCP font, subset if
   needed.
4. **Rendering.** Avoid blocking the main thread: memoize only where profiling
   shows cost; virtualize long lists; keep effects cheap; no layout thrashing in
   rAF loops.
5. **Network.** Avoid duplicate fetches of the same data (single source, cache).
   Stream/SSR the critical skeleton. Reduce redirects and third-party origins.
6. **Measurement protocol.** Baseline → change → re-measure with the same method
   (Lighthouse, web-vitals, profiler). "It feels faster" is not evidence; report
   numbers and scope.

## Verification

- Lighthouse (mobile preset) on the canonical route: perf ≥ 90, a11y ≥ 95, no
  CLS from images.
- `size-limit`/bundle analysis output checked in CI.
- Before/after measurement recorded for any perf task
  (`skills/optimization/performance-audit`).

See `rules/frontend/performance.md`,
`standards/nextjs/nextjs` (images/caching), skills `optimization/*`.

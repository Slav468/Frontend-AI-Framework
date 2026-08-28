# Checklist: Performance

Performance checklist for pages/flows. Measure before and after — an
optimization without numbers didn't happen (`rules/frontend/performance.md`).

## Network

- [ ] No sequential awaits that could be parallel; no N+1 request patterns.
- [ ] Identical requests deduped by the query layer; caching deliberate per
      resource class.
- [ ] Payloads trimmed; compression confirmed on responses.

## Assets

- [ ] Images: explicit dimensions, correct `sizes`, LCP image `priority`,
      rest lazy — no layout shift from media.
- [ ] Fonts: self-hosted, subset, only first-paint weights preloaded,
      fallback metrics adjusted.
- [ ] Heavy/rarely-used modules dynamically imported with designed loading
      states.

## Rendering

- [ ] Long lists virtualized or paginated beyond a few hundred rows.
- [ ] No profiler-verified render storms (identity churn, wide context
      subscriptions) — memo only with receipts.
- [ ] Below-fold content deferred behind intent-based triggers with
      layout-holding placeholders.

## Verification

- [ ] Checked on throttled network (Fast 3G), not localhost WiFi.
- [ ] Before/after numbers recorded (first-load JS, LCP, interaction
      latency, request count).

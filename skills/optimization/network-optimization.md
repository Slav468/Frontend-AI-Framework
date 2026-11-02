---
name: Network Optimization
description: Cut request cost — batching, caching, compression, HTTP priorities, waterfalls — diagnosed from the network tab, fixed at the cause.
tier: extended
tags:
    - optimization
---

# Network Optimization

Open the network tab on a throttled connection and watch the page load: the
waterfall shows exactly where time goes. Fix what the picture shows.

## When To Use

- Slow initial load or slow interactions; API chattiness suspected.

## Method

1. **Kill waterfalls first**: sequential awaits that could be parallel
   (`Promise.all`), request chains where B needs only an id known earlier,
   render-time fetch cascades (parent fetch → child fetch). Waterfalls are
   the cheapest seconds you'll ever save.
2. **Batch and dedupe**: N small requests per render → one batched request
   or the query layer's dedupe (identical keys share one request). N+1 API
   patterns are the same bug at the network level.
3. **Cache at the right layer**: HTTP caching headers for static/immutables,
   query-layer caching + stale-while-revalidate for server data
   (`rules/frontend/nextjs-data-caching.md`), service worker only if the
   project already has one.
4. **Compression and formats**: gzip/brotli on (check response headers),
   JSON payloads trimmed (no SELECT * serialized into the client), images
   covered by the image skill.
5. **Measure throttled**: Fast 3G profiles, before/after timing for each
   fix. Localhost WiFi hides every problem this skill solves.
6. **Warm the right origins**: `preconnect`/`dns-prefetch` for the few
   third-party origins the critical path truly needs (and no more — every
   hint opens a connection the page may never use); HTTP/2 or HTTP/3 where
   available so one connection carries the burst.

## Checkpoints

- No sequential awaits that can be parallel; N+1 patterns batched/deduped.
- Caching layers deliberate per resource class; payloads trimmed.
- Connection hints limited to origins the critical path uses.

## Done-when

- Before/after network traces show the waterfall flattened and request
  count/bytes reduced, with numbers recorded.

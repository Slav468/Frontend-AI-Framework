---
name: Websocket Integration
description: Integrate realtime messaging (WebSocket/SSE) with reconnect/backoff, heartbeats, outbox ordering and a UI that degrades gracefully when the socket dies.
tier: extended
tags:
    - api
category: api
allowed-tools: [browser-use, cline]
composes: [rules/*/api.yml]
requires: [rules/*/security.yml]
anti-patterns:
    - Do NOT rely on browser `close` event for socket death on mobile — networks switch silently; always use heartbeats
    - Do NOT reconnect without backoff + jitter — rapid reconnect loops crash servers and drain battery
    - Do NOT version-less protocol — unknown message types must be ignored safely, not crash the dispatch
    - Do NOT have per-component sockets — one app-scoped connection avoids leaks and state inconsistency
    - Do NOT forget to clean up on unmount — stale handler arrays cause memory leaks and security smells
---

# Websocket Integration

Keep a live connection useful: reconnect when it drops, detect silent death,
and never let the UI claim "live" while the socket is closed.

## When To Use

- Realtime features (chat, presence, live dashboards, notifications) are
  added, or the existing socket reconnects unreliably / duplicates events.

## Method

1. **Model connection states explicitly**: `connecting / open / reconnecting /
closed` — the UI reflects them (badge, banner, retry affordance). A silent
   dead socket presenting stale data as live is the worst failure mode.
2. **Reconnect with backoff + jitter**, capped, with a reset after a healthy
   period. On reconnect, resync: refetch current state (query invalidation) —
   messages missed while offline are recovered by fetch, not assumed.
3. **Heartbeat/timeout**: periodic ping; if no pong within N seconds, treat
   as dead and reconnect. Browsers do not always fire `close` on half-open
   connections (mobile network switches) — heartbeats are the only reliable
   signal.
4. **Ordering and idempotency**: attach client-generated ids to outgoing
   messages; handle server acks and duplicates. Outgoing sends while
   disconnected go to an outbox (with a visible "unsent" state) or fail
   explicitly — never silently vanish into a closed socket.
5. **Lifecycle and multiplexing**: one connection per app (a manager/store),
   not one per component; teardown on logout/route change closes the socket
   and clears handlers — stale handler arrays are a memory leak and a
   security smell.
6. **Version the protocol**: messages carry a schema/version, unknown types
   are ignored by default — an old client meeting a new event must drop it
   safely, not throw inside the dispatch table and kill the socket loop.

## Checkpoints

- Reconnect + backoff + resync implemented; state machine exposed to UI.
- Heartbeat detects dead sockets; missed-time data recovered on reconnect.
- Connection is app-scoped; cleanup verified on unmount/logout.
- Unknown message types ignored without crashing the event loop.

## Done-when

- Killing the server (or devtools offline) shows the reconnecting state, then
  recovers with correct data; no duplicate messages after resync.

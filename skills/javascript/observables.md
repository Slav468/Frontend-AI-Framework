---
name: Observables
description: Reactive streams with Observables/RxJS — when streams beat promises, operator discipline, subscription teardown and error paths.
tier: extended
tags:
  - javascript
  - architecture
---

# Observables

An Observable is a lazy, cancellable stream of many values over time; a
promise is a single future value. Choose by cardinality and time-shape, not
fashion.

## When To Use

- Many-values-over-time: user input gestures, scroll/resize, websocket
  messages, search-as-you-type with cancellation, drag streams, polling with
  backoff, event aggregation. Not for: single request/response — that is
  `async/await` (see `skills/javascript/async-best-practices`).

## The mechanics that matter

- **Creation**: from events (`fromEvent`), iterables (`from`), timers
  (`interval`/`timer`), or `new Observable(subscriber => …)` with **cleanup
  returned** from the subscribe function — that returned function is the
  teardown contract, like an unsubscriber.
- **Core operators**: `map/filter/scan` (pure transforms), `debounceTime/
  throttleTime` (rate control), `switchMap` (cancel previous on new — the
  default for type-ahead), `mergeMap` (concurrent), `exhaustMap` (ignore
  while busy — the default for submit buttons), `catchError` (recover),
  `takeUntil`/`take(1)` (completion).
- **Cancellation**: subscription returns unsubscribe; the operator chain that
  switches (`switchMap`) cancels inner work — this is the win over ad-hoc
  `AbortController` wiring for input streams.
- **Errors**: an errored stream is dead — `catchError` is not optional in
  long-lived streams; decide retry (`retry({ delay })` with backoff) vs
  fallback vs resubscribe.
- **Subjects** (`Subject`/`BehaviorSubject`/`ReplaySubject`) bridge
  imperative code into streams; a `BehaviorSubject` needs an initial value and
  is the stream-flavored state container. Multicast hot vs cold: cold
  observables re-run per subscriber — side effects inside them run N times.

## Rules

- Every subscription is stored or scoped (Angular `takeUntilDestroyed`,
  manual `Subscription.add`) — no anonymous fire-and-forget subscriptions in
  components; teardown is part of the component contract.
- Prefer the smallest operator set; `pipe` chains read left-to-right — order
  matters (`debounceTime` before `switchMap`).
- A stream with exactly one value and no cancellation need is refactored to a
  promise.
- Framework choice is deliberate: RxJS in Angular/legacy-heavy apps; in
  React/Vue apps prefer native patterns first, and stand-alone libs
  (`rxjs` ~30KB) only when operator algebra is actually used.

## Checkpoints

- Every subscription unsubscribes on teardown; every async map operator is
  deliberate about concurrency (`switchMap` vs `mergeMap` vs `exhaustMap`).
- Long-lived streams handle errors (`catchError`) and completion.
- No promise-shaped problems solved with observables (and vice versa).

## Done-when

- Streams exist where multiplicity/cancellation genuinely pays, teardown
  unsubscribes everything, error/retry paths are designed, and one-shot work
  stays on async/await.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.

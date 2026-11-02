---
name: Race Conditions in Async Operations
description: Deep-dive into race conditions, prevention patterns, and recovery strategies for frontend async operations
tier: extended
tags:
    - javascript
    - async
    - race-condition
---

# Race Conditions in Async Operations

Race conditions occur when the outcome of async operations depends on the unpredictable timing of multiple concurrent flows. In frontend development, these are
particularly insidious because they may never reproduce in testing yet cause bugs in production.

## When To Use

- Search inputs or filters that trigger requests on every keystroke
- Multiple API calls started around the same time that update shared UI state
- Non-idempotent write operations (POST/PUT/DELETE) that may be submitted twice
- Shared counters, caches, or in-memory state mutated by intervals or events

## Common Race Condition Patterns

### 1. Search-as-you-type

When a user types rapidly, each keystroke triggers a network request. The last request may arrive before an earlier one, but the earlier response may update UI state
after the later one, causing stale data to appear.

#### Prevention

- Use `AbortController` to cancel previous requests when a new one starts
- Track request generation timestamp/sequence number
- Ignore responses with stale sequence numbers

```javascript
let searchSequence = 0;
function search(query) {
    searchSequence++;
    const controller = new AbortController();

    fetch(`/api/search?q=${query}`, { signal: controller.signal })
        .then((res) => res.json())
        .then((data) => {
            if (data.sequence !== searchSequence) return; // stale response
            renderResults(data.items);
        })
        .catch((err) => {
            if (err.name !== 'AbortError') console.error(err);
        });

    // Cancel previous request on next keystroke
    previousController?.abort();
    previousController = controller;
}
```

### 2. Fetch-on-Mount with Re-mount

When a component mounts, fetches data, and then remounts (e.g., route change), the new mount triggers a new fetch while the old one may still be resolving.

#### Prevention

- Abort previous fetch in `useEffect` cleanup
- Use a mounted flag to ignore stale responses

```javascript
useEffect(() => {
    let mounted = true;
    let sequence = 0;

    async function loadData() {
        sequence++;
        const result = await fetchData(id);
        if (mounted && sequence === result.sequence) {
            setState(result.data);
        }
    }

    loadData();

    return () => {
        mounted = false;
        abortController?.abort();
    };
}, [id]);
```

### 3. Parallel Requests with Interdependent Results

When two fetches depend on each other's data but are started simultaneously.

#### Prevention

- Use sequential `await` when there's a real ordering constraint
- Use `Promise.allSettled` when independence is desired with partial failure handling
- Never assume execution order in concurrent code

```javascript
useEffect(() => {
    async function fetchDataA() {
        const resultA = await fetch('/api/data-a');
        const resultB = await fetch('/api/data-b', {
            headers: { 'X-Dependency': resultA.text },
        });
        setResults({ a: resultA, b: resultB });
    }
    fetchDataA();
}, [id]);
```

## Recovery Strategies

When a race condition is detected:

1. **State reset**: Clear UI state and re-fetch with correct ordering
2. **Graceful degradation**: Show last known good state + stale warning
3. **Idempotent operations**: Design APIs/operations so repeated execution is safe
4. **User feedback**: Inform the user when data may be stale and provide a refresh control

## Checkpoints

- [ ] All search inputs have `AbortController`-based cancellation
- [ ] Mount/unmount cycles don't leave floating promises
- [ ] Race conditions are handled with sequence numbers or abort flags
- [ ] UI shows appropriate loading/stale state indicators
- [ ] No console errors from uncaught promise rejections

## Done-when

- Rapid interactions (typing, scrolling) produce no stale-render bugs
- Teardown leaves no pending network work or event listeners
- Performance profiler shows handler work batched, not per-event
- All floating promises have explicit `.catch` handlers

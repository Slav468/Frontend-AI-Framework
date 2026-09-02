---
name: Async Best Practices
description: Patterns for predictable, cancellable async code — AbortController, throttling/debouncing, parallel vs sequential execution.
tier: core
tags:
  - javascript
---

# Async Best Practices

Patterns for writing predictable, cancellable async code.

## Cancellation with AbortController

- Create `AbortController` at the scope that owns the teardown (component unmount, route change)
- Always pass `signal` to fetch requests and observable subscriptions

```javascript
const controller = new AbortController();

fetch('/api/data', { signal: controller.signal })
  .then(handleResponse)
  .catch((error) => {
    if (error.name === 'AbortError') return; // expected cancellation
    throw error;
  });

// Call on teardown:
// controller.abort();
```

## Throttling vs Debouncing

- **Throttle**: limit calls to once per interval (scroll, mouse move)
- **Debounce**: delay until quiet period (search input, resize)

```javascript
// Throttle example
function throttle(func, limit) {
  let inThrottle;
  return function(...args) {
    const context = this;
    if (!inThrottle) {
      func.apply(context, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}
```

## Parallel vs Sequential Execution

- Use `Promise.all()` for independent parallel operations
- Use sequential `await` only when order matters or rate limits apply

```javascript
// ✅ Parallel
const [user, posts] = await Promise.all([
  fetchUser(id),
  fetchPosts(id)
]);

// ❌ Sequential (unnecessary)
const user = await fetchUser(id);
const posts = await fetchPosts(id);
```

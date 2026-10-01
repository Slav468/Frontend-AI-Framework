---
name: Error Handling
description: Strategies for robust error handling in JavaScript — expected vs unexpected errors, try/catch patterns, custom errors, global handlers.
tier: core
tags:
  - javascript
---

# Error Handling

Strategies for robust error handling in JavaScript applications.

## Expected vs Unexpected Errors

- **Expected errors** (network failures, validation errors): handle gracefully with user feedback.
- **Unexpected errors** (bugs, null references): log with context, do not silently swallow.

## Try/Catch Patterns

```javascript
// ✅ Good: structured approach
try {
    const data = await fetchData();
    processResult(data);
} catch (error) {
    if (isNetworkError(error)) {
        showMessage('Connection failed. Please try again.');
    } else {
        logError(error);
        showMessage('Something went wrong.');
    }
}

// ❌ Avoid: empty catch blocks
try {
    riskyOperation();
} catch {
    // silently swallowed — impossible to debug
}
```

## Custom Errors

- Extend `Error` for domain-specific failures
- Include context (user, request ID, timestamp)

```javascript
class ApiError extends Error {
    constructor(message, status, context) {
        super(message);
        this.status = status;
        this.context = context;
    }
}
```

## Promise Chain Error Handling

- Always attach `.catch()` to unhandled promise chains
- Use `Promise.allSettled()` when partial success is acceptable

## Global Error Handlers

- Set up `window.onerror` and `unhandledrejection` for last-resort logging
- Report errors with stack traces, not swallow them

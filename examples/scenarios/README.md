# Executable example scenarios

These tests are the D2 executable-scenario layer for the coded examples.

A scenario is intentionally user-flow oriented rather than implementation-oriented:

```text
user task → routed example → context/skills documented by the example
→ UI/service behavior → verification assertions
```

Current scenarios:

| Scenario | Example                   | Flow                                                               | Primary evidence               |
| -------- | ------------------------- | ------------------------------------------------------------------ | ------------------------------ |
| CRUD-01  | `examples/crud`           | load list → create post → list invalidation → created item visible | UI + service + query cache     |
| CRUD-02  | `examples/crud`           | invalid input → field error → corrected submit                     | form validation + mutation     |
| AUTH-01  | `examples/authentication` | login → session cache → protected content                          | form + auth state              |
| AUTH-02  | `examples/authentication` | parallel 401s → one refresh → retries                              | single-flight service behavior |
| AUTH-03  | `examples/authentication` | forbidden session → no login redirect                              | 403 ≠ 401                      |

The scenario tests are run by `npm run test:examples` and `node examples/run-ci.js`.

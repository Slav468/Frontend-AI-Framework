# API Contracts Template

```ts
export interface ApiError {
    code: string;
    message: string;
}

export interface ApiResponse<T> {
    data: T;
    error?: ApiError;
}
```

Validate runtime data at external boundaries.

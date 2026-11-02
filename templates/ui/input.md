# Input Template

```tsx
<div>
    <label htmlFor={id}>{label}</label>

    <input
        id={id}
        name={name}
        aria-invalid={hasError}
        aria-describedby={hasError ? errorId : undefined}
    />

    {hasError ? (
        <p
            id={errorId}
            role='alert'
        >
            {errorMessage}
        </p>
    ) : null}
</div>
```

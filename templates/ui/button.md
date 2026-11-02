# Button Template

```tsx
<button
    type='button'
    disabled={disabled || isLoading}
    aria-busy={isLoading}
>
    {isLoading ? 'Loading...' : children}
</button>
```

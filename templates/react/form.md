# Form Template

```tsx
<form
    onSubmit={handleSubmit}
    noValidate
>
    <label htmlFor='field'>Field</label>
    <input
        id='field'
        name='field'
    />

    {error ? <p role='alert'>{error}</p> : null}

    <button
        type='submit'
        disabled={isSubmitting}
    >
        {isSubmitting ? 'Submitting...' : 'Submit'}
    </button>
</form>
```

Required states: idle, submitting, validation error, server error and success.

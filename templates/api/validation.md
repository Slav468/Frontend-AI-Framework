# API Validation Template

```ts
const result = schema.safeParse(input);

if (!result.success) {
    return {
        ok: false,
        error: 'Invalid input',
    };
}

const data = result.data;
```

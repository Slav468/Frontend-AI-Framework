# API Service Template

```ts
export async function fetchResource(id: string, signal?: AbortSignal) {
    const response = await fetch(`/api/resource/${id}`, { signal });

    if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
    }

    return response.json();
}
```

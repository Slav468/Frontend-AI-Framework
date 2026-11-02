# Service Template

```ts
export interface ExampleService {
    getExample(id: string): Promise<Example>;
}

export function createExampleService(client: ApiClient): ExampleService {
    return {
        getExample: (id) => client.get(`/examples/${id}`),
    };
}
```

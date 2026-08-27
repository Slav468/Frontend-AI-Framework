# Template: API Service Module

Baseline scaffold for a typed API client function for one resource.

## Template

```ts
import { z } from 'zod';

const ThingSchema = z.object({
  id: z.string(),
  name: z.string(),
});

export type Thing = z.infer<typeof ThingSchema>;

export async function getThing(id: string): Promise<Thing> {
  const res = await fetch(`/api/things/${id}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch thing ${id}: ${res.status}`);
  }
  const json = await res.json();
  return ThingSchema.parse(json);
}
```

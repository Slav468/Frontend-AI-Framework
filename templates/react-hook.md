# Template: Custom Hook

Baseline scaffold for a custom hook.

## Template

```ts
import { useState, useCallback } from 'react';

interface UseThingResult {
  value: unknown;
  doSomething: () => void;
}

export function useThing(): UseThingResult {
  const [value, setValue] = useState<unknown>(null);

  const doSomething = useCallback(() => {
    // logic
  }, []);

  return { value, doSomething };
}
```

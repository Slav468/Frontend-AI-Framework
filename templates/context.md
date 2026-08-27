# Template: React Context

Baseline scaffold for a typed context with a safe consumer hook.

## Template

```tsx
import { createContext, useContext } from 'react';

interface ThingContextValue {
  // define context value shape
}

const ThingContext = createContext<ThingContextValue | undefined>(undefined);

export function useThingContext(): ThingContextValue {
  const ctx = useContext(ThingContext);
  if (!ctx) {
    throw new Error('useThingContext must be used within a ThingProvider');
  }
  return ctx;
}

export { ThingContext };
```

# Template: Context Provider

Baseline scaffold for a provider component pairing with a context template.

## Template

```tsx
import { type ReactNode, useMemo } from 'react';
import { ThingContext } from './ThingContext';

interface ThingProviderProps {
    children: ReactNode;
}

export function ThingProvider({ children }: ThingProviderProps) {
    // state/logic here

    const value = useMemo(
        () => ({
            // context value
        }),
        [/* deps */],
    );

    return <ThingContext.Provider value={value}>{children}</ThingContext.Provider>;
}
```

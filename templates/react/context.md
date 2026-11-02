# React Context Template

```tsx
import { createContext, useContext } from 'react';

type ContextValue = {
    // state and actions
};

const Context = createContext<ContextValue | null>(null);

export function Provider({ children }: { children: React.ReactNode }) {
    const value = {
        // value
    };

    return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useExampleContext() {
    const context = useContext(Context);

    if (!context) {
        throw new Error('useExampleContext must be used within Provider');
    }

    return context;
}
```

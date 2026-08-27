# Template: Next.js Layout (App Router)

Baseline scaffold for a route segment layout.

## Template

```tsx
import { type ReactNode } from 'react';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div>
      {/* shared nav/sidebar/etc */}
      {children}
    </div>
  );
}
```

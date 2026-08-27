# Template: React Component

Baseline scaffold for a new function component (React 19 / TypeScript). Adjust styling import to match the project's convention.

## Template

```tsx
import { type FC } from 'react';

interface ComponentNameProps {
  // define props here
}

export const ComponentName: FC<ComponentNameProps> = ({ /* props */ }) => {
  return (
    <div>
      {/* markup */}
    </div>
  );
};
```

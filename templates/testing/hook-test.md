# Hook Test Template

```ts
import { renderHook } from '@testing-library/react';

describe('useExample', () => {
    it('returns expected state', () => {
        const { result } = renderHook(() => useExample());

        // assertions
    });
});
```

# Next.js Client Component Template

```tsx
'use client';

import { useState } from 'react';

export function ClientComponent() {
    const [value, setValue] = useState('');

    return (
        <button
            type='button'
            onClick={() => setValue('updated')}
        >
            {value || 'Update'}
        </button>
    );
}
```

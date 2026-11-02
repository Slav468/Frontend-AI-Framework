# Template: Component Test

Baseline scaffold for a Testing Library component test.

## Template

```tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { ComponentName } from './ComponentName';

describe('ComponentName', () => {
    it('renders expected content', () => {
        render(<ComponentName />);
        expect(screen.getByRole('button', { name: /submit/i })).toBeInTheDocument();
    });

    it('handles user interaction', () => {
        render(<ComponentName />);
        fireEvent.click(screen.getByRole('button', { name: /submit/i }));
        expect(screen.getByText(/success/i)).toBeInTheDocument();
    });
});
```

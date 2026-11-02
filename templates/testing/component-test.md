# Component Test Template

```tsx
import { render, screen } from '@testing-library/react';

describe('Component', () => {
    it('renders expected content', () => {
        render(<Component />);

        expect(screen.getByRole('...')).toBeInTheDocument();
    });
});
```

Test user-visible behavior rather than internal implementation details.

---
name: React Design Tokens
description: Integrating design tokens with React components — theme provider, type-safe token access, CSS variable fallbacks via SCSS bridge, dark mode.
tags:
  - react
  - scss
---

# React Design Tokens

Integrating design tokens (colors, spacing, typography) with React components.

## Token Consumption Strategy

1. **Primitives** → defined in SCSS with `!default` (fallback values)
2. **Semantic tokens** → mapped to CSS custom properties in `:root`
3. **Components** → consume `var(--semantic-token)` with SCSS fallback

## Theme Provider Pattern

```tsx
// ThemeContext.tsx (React 19: <Context> renders the provider, no .Provider;
// on React <=18 use <ThemeContext.Provider> — see rules/frontend/react-18.md)
interface Theme {
    colors: Record<string, string>;
    spacing: Record<string, string>;
}

const ThemeContext = createContext<Theme>(null!);

function ThemeProvider({
    theme,
    children,
}: {
    theme: Theme;
    children: ReactNode;
}) {
    return <ThemeContext value={theme}>{children}</ThemeContext>;
}
```

Strict Mode double-renders components in development; token/theme reads must be
pure (no mutation of shared token objects inside render).

## Type-Safe Token Access

```typescript
// tokens/types.ts
interface DesignTokens {
  colors: {
    primary: string;
    secondary: string;
    background: string;
  };
  spacing: {
    sm: string;
    md: string;
    lg: string;
  };
}

// Hook for type-safe access
function useTokens(): DesignTokens {
  const theme = useContext(ThemeContext);
  return {
    colors: theme.colors,
    spacing: theme.spacing,
  };
}

// Usage
const Button = () => {
  const tokens = useTokens();
  return <button style={{ backgroundColor: tokens.colors.primary }}>Click</button>;
};
```

## CSS Variable Fallbacks via SCSS Bridge

```scss
// _tokens.scss
$color-primary: #0066dd !default;
$color-background: #ffffff !default;
$space-md: 1rem !default;

:root {
    --color-primary: #{$color-primary};
    --color-background: #{$color-background};
    --space-md: #{$space-md};
}
```

```tsx
// In component
function Card({ children }: CardProps) {
    return <div className={styles.card}>{children}</div>;
}
```

```scss
.card {
    background-color: var(--color-background, $color-background);
    padding: var(--space-md, $space-md);
}
```

## Theme Switching

```tsx
// Runtime theme switch via CSS custom properties
<button
    onClick={() => {
        document.documentElement.style.setProperty('--color-background', '#1a1a1a');
    }}
>
    Toggle dark mode
</button>
```

## Dark Mode Support

```typescript
// Conditional token loading
const themes = {
    light: {
        '--color-background': '#ffffff',
        '--color-text': '#1a1a1a',
    },
    dark: {
        '--color-background': '#1a1a1a',
        '--color-text': '#ffffff',
    },
};

function ThemeLoader({ theme = 'light' }: { theme: 'light' | 'dark' }) {
    useEffect(() => {
        Object.entries(themes[theme]).forEach(([key, value]) => {
            document.documentElement.style.setProperty(key, value);
        });
    }, [theme]);
}
```

## Integration with SCSS Variables

- See `skills/scss/design-tokens.md` for SCSS token architecture
- SCSS variables provide build-time values → CSS custom properties for runtime changes
- Always define SCSS `!default` fallbacks matching the token source system

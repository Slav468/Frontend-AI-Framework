# React Component Template

## Structure

```text
Component/
├── Component.tsx
├── Component.types.ts
├── Component.module.scss
└── index.ts
```

## Implementation

```tsx
type ComponentProps = {
    // explicit props
};

export function Component({}: ComponentProps) {
    return <section>{/* implementation */}</section>;
}
```

## Checklist

- focused responsibility
- semantic HTML
- accessible states
- responsive behavior
- typed props

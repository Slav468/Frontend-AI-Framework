---
name: Component Composition
description: Patterns for composing React/TSX components — children as render functions, slots, compound components, prop drilling prevention, ref forwarding.
tier: core
tags:
  - react
---

# Component Composition

Patterns for composing React/TSX components effectively.

## Composition vs Inheritance

- Prefer composition over inheritance (props.children, render props, slots)
- Use the "compound component" pattern for related components that share implicit state

## Children Patterns

### 1. Children as a Render Function

```tsx
function DataProvider<T>({
    children,
}: {
    children: (data: T) => ReactNode;
    source: string;
}) {
    const [data, setData] = useState<T | null>(null);
    useEffect(() => {
        fetchData(source).then(setData);
    }, [source]);
    return children(data);
}

// Usage
<DataProvider source='/api/user'>
    {(user) => (user ? <UserProfile user={user} /> : <Loading />)}
</DataProvider>;
```

### 2. Slot-based Composition

```tsx
function Card({
    title,
    children,
    footer,
}: {
    title: ReactNode;
    children: ReactNode;
    footer?: ReactNode;
}) {
    return (
        <div className='card'>
            <header>{title}</header>
            <main>{children}</main>
            {footer && <footer>{footer}</footer>}
        </div>
    );
}

// Usage
<Card
    title='Welcome'
    footer={<Button>Continue</Button>}
>
    <p>Content goes here</p>
</Card>;
```

### 3. Compound Components

```tsx
const Tabs = ({
    children,
    defaultValue,
}: {
    children: ReactNode;
    defaultValue: string;
}) => {
    const [value, setValue] = useState(defaultValue);
    return (
        <TabsContext.Provider value={{ value, setValue }}>
            <div className='tabs'>{children}</div>
        </TabsContext.Provider>
    );
};

Tabs.List = function TabsList({ children }: { children: ReactNode }) {
    return <div className='tabs-list'>{children}</div>;
};

Tabs.Tab = function TabsTab({
    value,
    children,
}: {
    value: string;
    children: ReactNode;
}) {
    const { setValue } = useContext(TabsContext);
    return <button onClick={() => setValue(value)}>{children}</button>;
};

Tabs.Panel = function TabsPanel({
    value,
    children,
}: {
    value: string;
    children: ReactNode;
}) {
    const { value: currentValue } = useContext(TabsContext);
    return currentValue === value ? <div>{children}</div> : null;
};
```

## Prop Drilling Prevention

- Use Context for state needed by many components
- Use Composition (render props, slots) for one-off cases
- Use `pick` and `spread` patterns for flexible prop forwarding

## Default Props vs Destructured Defaults

```tsx
// ✅ Good: destructured defaults
function Button({
    variant = 'primary',
    size = 'md',
    ...props
}: ButtonProps = {}) {
    // ...
}

// ❌ Avoid: defaultProps (deprecated in function components)
Button.defaultProps = {
    variant: 'primary',
    size: 'md',
};
```

## Forwarding Refs

- Use `React.forwardRef` when wrapping DOM elements and needing to expose refs

```tsx
const Input = forwardRef<HTMLInputElement, InputProps>(
    ({ className, ...props }, ref) => (
        <input
            ref={ref}
            className={className}
            {...props}
        />
    ),
);
```

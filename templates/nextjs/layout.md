# Next.js Layout Template

```tsx
export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <>
            {/* shared UI */}
            <main>{children}</main>
        </>
    );
}
```

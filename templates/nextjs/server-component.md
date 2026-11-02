# Next.js Server Component Template

```tsx
type Props = {
    // server-safe props
};

export default async function ServerComponent({}: Props) {
    const data = await getData();

    return <section>{/* render data */}</section>;
}
```

Prefer a Server Component unless client behavior is required.

# Modal Template

```tsx
<Dialog
    open={open}
    onOpenChange={setOpen}
    aria-labelledby='dialog-title'
>
    <h2 id='dialog-title'>Title</h2>

    {/* content */}

    <button
        type='button'
        onClick={onClose}
    >
        Close
    </button>
</Dialog>
```

Requirements: keyboard access, focus visibility, labeling, escape behavior and focus return.

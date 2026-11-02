# Template: Accessible Dropdown

Baseline scaffold — for most cases prefer a native `<select>`; use this pattern only when a native select can't meet the design requirement.

## Template

```tsx
import { useState, useRef } from 'react';

interface Option {
    value: string;
    label: string;
}

interface DropdownProps {
    options: Option[];
    value: string;
    onChange: (value: string) => void;
    label: string;
}

export function Dropdown({ options, value, onChange, label }: DropdownProps) {
    const [open, setOpen] = useState(false);
    const buttonRef = useRef<HTMLButtonElement>(null);

    return (
        <div>
            <button
                ref={buttonRef}
                aria-haspopup='listbox'
                aria-expanded={open}
                onClick={() => setOpen((o) => !o)}
            >
                {label}: {options.find((o) => o.value === value)?.label}
            </button>
            {open && (
                <ul role='listbox'>
                    {options.map((opt) => (
                        <li
                            key={opt.value}
                            role='option'
                            aria-selected={opt.value === value}
                            tabIndex={0}
                            onClick={() => {
                                onChange(opt.value);
                                setOpen(false);
                            }}
                        >
                            {opt.label}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
```

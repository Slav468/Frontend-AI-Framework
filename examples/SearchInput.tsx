// SearchInput - text input with a 300ms debounce. Calls onSearch(value) after
// the pause; clears the pending timer on unmount. (EVAL-06 target)
import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';

type OnSearch = (value: string) => void;

export function SearchInput({
    onSearch,
    placeholder = 'Search…',
    debounceMs = 300,
}: {
    onSearch: OnSearch;
    placeholder?: string;
    debounceMs?: number;
}) {
    const [value, setValue] = useState('');
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        return () => {
            if (timer.current) clearTimeout(timer.current);
        };
    }, []);

    const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
        const v = e.currentTarget.value.trim();
        setValue(v);
        if (timer.current) clearTimeout(timer.current);
        if (v === '') return; // empty string must not trigger onSearch
        timer.current = setTimeout(() => onSearch(v), debounceMs);
    };

    return (
        <input
            type='search'
            value={value}
            placeholder={placeholder}
            onChange={handleChange}
        />
    );
}

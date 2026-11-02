import { useState, useEffect, useCallback } from 'react';

export default function SearchInput({ onSearch, debounceMs = 300 }) {
    const [value, setValue] = useState('');
    const [timer, setTimer] = useState(null);

    const handleChange = useCallback(
        (e) => {
            setValue(e.target.value);
            if (timer) clearTimeout(timer);
            const id = setTimeout(() => {
                onSearch(e.target.value);
            }, debounceMs);
            setTimer(id);
        },
        [onSearch, debounceMs],
    );

    useEffect(() => {
        return () => {
            if (timer) clearTimeout(timer);
        };
    }, [timer]);

    return (
        <input
            type='text'
            value={value}
            onChange={handleChange}
            placeholder='Поиск…'
        />
    );
}

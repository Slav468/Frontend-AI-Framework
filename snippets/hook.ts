import { useState, useCallback, useEffect } from 'react';

interface UseToggleResult {
    value: boolean;
    toggle: () => void;
    setTrue: () => void;
    setFalse: () => void;
}

export function useToggle(initial = false): UseToggleResult {
    const [value, setValue] = useState(initial);

    const toggle = useCallback(() => setValue((v) => !v), []);
    const setTrue = useCallback(() => setValue(true), []);
    const setFalse = useCallback(() => setValue(false), []);

    return { value, toggle, setTrue, setFalse };
}

// Example: hook with cleanup (event listener)
export function useWindowWidth(): number {
    const [width, setWidth] = useState(() =>
        typeof window !== 'undefined' ? window.innerWidth : 0,
    );

    useEffect(() => {
        const handleResize = () => setWidth(window.innerWidth);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    return width;
}

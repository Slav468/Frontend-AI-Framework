// Snippet from rules/frontend/hooks.md — lazy useState initialization.
// Type-check target: useState<Item[]> with placeholder Item type.
import { useState } from 'react';
import type { Item } from './types';

export const [items, setItems] = useState<Item[]>(() => {
    try {
        const data = localStorage.getItem('key');
        if (!data) return [];
        const parsed = JSON.parse(data);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
});

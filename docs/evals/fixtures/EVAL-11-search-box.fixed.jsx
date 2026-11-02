import { useState, useEffect } from 'react';

export default function SearchBox({ onSearch }) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);

    // FIX: функциональное обновление setResults(prev => ...) — не полагаемся
    // на `results` из замыкания effect'а
    useEffect(() => {
        const search = query.trim();
        if (!search) return;
        const newResults = onSearch(search);
        setResults((prev) => [...prev, newResults]);
    }, [query, onSearch]);

    return (
        <div>
            <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
            />
            <ul>
                {results.map((r) => (
                    <li key={r}>{r}</li>
                ))}
            </ul>
        </div>
    );
}

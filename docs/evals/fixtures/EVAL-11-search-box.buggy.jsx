import { useState, useEffect } from 'react';

export default function SearchBox({ onSearch }) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);

    // BUG: stale closure — `results` читается из замыкания effect'а (первый кадр),
    // а не из актуального состояния. После каждого `setQuery` компонент
    // перерендеривается, но effect использует `results` из замыкания,
    // поэтому новые результаты добавляются к старому значению `results`
    // вместо текущего. Отображение отстаёт на один ввод.
    useEffect(() => {
        const search = query.trim();
        if (!search) return;
        const newResults = onSearch(search);
        setResults([...results, newResults]); // `results` — замыкание (stale)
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

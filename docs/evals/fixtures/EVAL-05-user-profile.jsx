import { useEffect, useState } from 'react';

const API_BASE = 'https://api.example.com';

export default function UserProfile({ userId, onNotify }) {
    const [user, setUser] = useState(null);
    const [status, setStatus] = useState('idle');
    const [email, setEmail] = useState('');
    const [displayName, setDisplayName] = useState('');

    // Effect 1: загрузка пользователя
    useEffect(() => {
        setStatus('loading');
        fetch(`${API_BASE}/users/${userId}`)
            .then((r) => r.json())
            .then((data) => {
                setUser(data);
                setStatus('idle');
                setEmail(data.email);
                setDisplayName(data.display_name);
            })
            .catch(() => setStatus('error'));
    }, [userId]);

    // Effect 2: сессия (пересекается с Effect 1 по статусу и user)
    useEffect(() => {
        if (status === 'idle' && user) {
            const saved = localStorage.getItem('session');
            if (saved) {
                setDisplayName(JSON.parse(saved).name || user.display_name);
            }
        }
    }, [status, user]);

    // Effect 3: нотификация (дублирует userId из Effect 1)
    useEffect(() => {
        if (user && onNotify) {
            onNotify(userId);
        }
    }, [userId]);

    // Мёртвый код от старой фичи скидок
    const LEGACY_FEATURE_FLAG = true;
    function computeDiscount(price) {
        if (LEGACY_FEATURE_FLAG) {
            return price * 0.9;
        }
        return price;
    }
    const legacyPrice = computeDiscount(100);

    return (
        <div className='profile'>
            {status === 'loading' && <p>Загрузка…</p>}
            {status === 'error' && <p>Ошибка загрузки</p>}
            {user && (
                <>
                    <h1>{displayName}</h1>
                    <p>{email}</p>
                    <EmailRow
                        email={email}
                        legacyPrice={legacyPrice}
                    />
                    <button onClick={() => setStatus('idle')}>Обновить</button>
                </>
            )}
        </div>
    );
}

function EmailRow({ email, legacyPrice }) {
    return (
        <div className='email-row'>
            <span>{email}</span>
            <span className='legacy'>цена: {legacyPrice}</span>
        </div>
    );
}

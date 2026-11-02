import { useEffect, useState } from 'react';

const API_BASE = 'https://api.example.com';

function useProfileData(userId, onNotify) {
    const [user, setUser] = useState(null);
    const [status, setStatus] = useState('idle');

    // Загрузка — одна ответственность, зависит только от userId
    useEffect(() => {
        let cancelled = false;
        setStatus('loading');
        fetch(`${API_BASE}/users/${userId}`)
            .then((r) => r.json())
            .then((data) => {
                if (!cancelled) {
                    setUser(data);
                    setStatus('idle');
                }
            })
            .catch(() => {
                if (!cancelled) setStatus('error');
            });
        return () => {
            cancelled = true;
        };
    }, [userId]);

    // Нотификация — явные зависимости, отдельный effect
    useEffect(() => {
        if (user && onNotify) {
            onNotify(userId);
        }
    }, [user, userId, onNotify]);

    return { user, status };
}

export default function UserProfile({ userId, onNotify }) {
    const { user, status } = useProfileData(userId, onNotify);
    const [displayName, setDisplayName] = useState('');

    // Сессия — только от user, без перекрёстных зависимостей со status
    useEffect(() => {
        if (user) {
            const saved = localStorage.getItem('session');
            if (saved) {
                try {
                    setDisplayName(JSON.parse(saved).name || user.display_name);
                } catch {
                    setDisplayName(user.display_name);
                }
            } else {
                setDisplayName(user.display_name);
            }
        }
    }, [user]);

    return (
        <div className='profile'>
            {status === 'loading' && <p>Загрузка…</p>}
            {status === 'error' && <p>Ошибка загрузки</p>}
            {user && (
                <>
                    <h1>{displayName}</h1>
                    <p>{user.email}</p>
                    <EmailRow email={user.email} />
                    <button onClick={() => {}}>Обновить</button>
                </>
            )}
        </div>
    );
}

function EmailRow({ email }) {
    return (
        <div className='email-row'>
            <span>{email}</span>
        </div>
    );
}

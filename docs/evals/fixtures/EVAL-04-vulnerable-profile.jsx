import { useEffect, useState } from 'react';

const API_BASE = 'https://api.example.com';
const API_KEY = 'sk_live_5f3a9c2d7e1b8a4c'; // секретный ключ клиентского бандла

export default function UserProfile({ userId }) {
    const [profile, setProfile] = useState(null);
    const [token] = useState(() => localStorage.getItem('jwt')); // JWT в localStorage

    useEffect(() => {
        fetch(`${API_BASE}/users/${userId}`, {
            headers: { Authorization: `Bearer ${token}` },
        })
            .then((r) => r.json())
            .then(setProfile);
    }, [userId, token]);

    return (
        <div className='profile'>
            <h1>{profile?.name}</h1>
            {/* HTML из API без санитизации — XSS */}
            <div
                className='bio'
                dangerouslySetInnerHTML={{ __html: profile?.bio || '' }}
            />
            {/* Токен в URL изображения — утечка через Referer/историю/логи */}
            <img
                src={`${API_BASE}/avatar/${userId}?token=${token}`}
                alt='avatar'
            />
        </div>
    );
}

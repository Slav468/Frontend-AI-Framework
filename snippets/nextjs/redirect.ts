import { redirect } from 'next/navigation';

export function requireAuthenticated(user: User | null) {
    if (!user) redirect('/login');
    return user;
}

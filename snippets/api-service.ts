import { z } from 'zod';

const UserSchema = z.object({
    id: z.string(),
    name: z.string(),
    email: z.string().email(),
});

export type User = z.infer<typeof UserSchema>;

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? '/api';

async function request<T>(path: string, schema: z.ZodType<T>, init?: RequestInit): Promise<T> {
    const res = await fetch(`${BASE_URL}${path}`, init);
    if (!res.ok) {
        throw new Error(`Request failed: ${res.status} ${res.statusText}`);
    }
    const json = await res.json();
    return schema.parse(json);
}

export const userApi = {
    getById: (id: string) => request(`/users/${id}`, UserSchema),
    list: () => request(`/users`, z.array(UserSchema)),
    create: (data: Omit<User, 'id'>) =>
        request(`/users`, UserSchema, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        }),
};

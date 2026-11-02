// Snippet from skills/forms/validation.md — zod schema with cross-field refine.
// Type-check target: z.object + refine + async refine.
import { z } from 'zod';

export const schema = z
    .object({
        email: z.string().email(),
        password: z.string().min(8),
        confirm: z.string(),
    })
    .refine((d) => d.password === d.confirm, {
        message: "Passwords don't match",
        path: ['confirm'],
    })
    .refine(
        async (d) => {
            const exists = await checkEmailExists(d.email);
            return !exists;
        },
        { message: 'Email already taken', path: ['email'] },
    );

declare function checkEmailExists(email: string): Promise<boolean>;

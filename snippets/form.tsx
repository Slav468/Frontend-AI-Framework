import { useState, type FormEvent } from 'react';
import { z } from 'zod';

const SignupSchema = z.object({
    email: z.string().email('Enter a valid email'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
});

type SignupData = z.infer<typeof SignupSchema>;

interface SignupFormProps {
    onSubmit: (data: SignupData) => Promise<void>;
}

export function SignupForm({ onSubmit }: SignupFormProps) {
    const [values, setValues] = useState({ email: '', password: '' });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        const result = SignupSchema.safeParse(values);
        if (!result.success) {
            const fieldErrors: Record<string, string> = {};
            for (const issue of result.error.issues) {
                fieldErrors[String(issue.path[0])] = issue.message;
            }
            setErrors(fieldErrors);
            return;
        }
        setErrors({});
        setSubmitting(true);
        try {
            await onSubmit(result.data);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <form
            onSubmit={handleSubmit}
            noValidate
        >
            <div>
                <label htmlFor='email'>Email</label>
                <input
                    id='email'
                    type='email'
                    value={values.email}
                    onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))}
                    aria-invalid={!!errors.email}
                    aria-describedby={errors.email ? 'email-error' : undefined}
                />
                {errors.email && (
                    <p
                        id='email-error'
                        role='alert'
                    >
                        {errors.email}
                    </p>
                )}
            </div>

            <div>
                <label htmlFor='password'>Password</label>
                <input
                    id='password'
                    type='password'
                    value={values.password}
                    onChange={(e) => setValues((v) => ({ ...v, password: e.target.value }))}
                    aria-invalid={!!errors.password}
                    aria-describedby={errors.password ? 'password-error' : undefined}
                />
                {errors.password && (
                    <p
                        id='password-error'
                        role='alert'
                    >
                        {errors.password}
                    </p>
                )}
            </div>

            <button
                type='submit'
                disabled={submitting}
            >
                {submitting ? 'Creating account…' : 'Sign up'}
            </button>
        </form>
    );
}

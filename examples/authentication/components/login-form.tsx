// UI for the login form lifecycle via a React 19 form action (useActionState).
// Double-submit guarded by isPending, not disabling (skills/ui/form-ux).
// Mirrors examples/crud/components/post-form.tsx.
import { useActionState } from 'react';
import { AuthServiceError, loginInput, type LoginInput } from '../schema';
import { useLogin } from '../hooks/use-auth';

type FormState = { errors: Record<string, string[]> | null; loggedIn: boolean };
const initialFormState: FormState = { errors: null, loggedIn: false };

export function LoginForm({ onLogin }: { onLogin: () => void }) {
    const login = useLogin();

    async function submitAction(_prev: FormState, formData: FormData): Promise<FormState> {
        const parsed = loginInput.safeParse({
            email: String(formData.get('email') ?? ''),
            password: String(formData.get('password') ?? ''),
        });
        if (!parsed.success) {
            const fieldErrors: Record<string, string[]> = {};
            for (const issue of parsed.error.issues) {
                (fieldErrors[issue.path[0] as string] ??= []).push(issue.message);
            }
            return { errors: fieldErrors, loggedIn: false };
        }

        try {
            await login.mutateAsync(parsed.data satisfies LoginInput);
            onLogin();
            return { errors: null, loggedIn: true };
        } catch (err) {
            // Service errors arrive typed (AuthServiceError from ../schema).
            if (err instanceof AuthServiceError && err.payload.kind === 'validation') {
                return { errors: err.payload.fieldErrors, loggedIn: false };
            }
            return {
                errors: { form: ['Не удалось войти. Проверьте email и пароль.'] },
                loggedIn: false,
            };
        }
    }

    const [state, formAction, isPending] = useActionState(submitAction, initialFormState);
    const errors = state.errors;

    return (
        <form
            action={formAction}
            noValidate
        >
            {errors?.form && <p role='alert'>{errors.form[0]}</p>}

            <label htmlFor='email'>Email</label>
            <input
                id='email'
                name='email'
                type='email'
                autoComplete='email'
                required
                aria-invalid={Boolean(errors?.email)}
                aria-describedby={errors?.email ? 'email-error' : undefined}
            />
            {errors?.email && <p id='email-error'>{errors.email[0]}</p>}

            <label htmlFor='password'>Пароль</label>
            <input
                id='password'
                name='password'
                type='password'
                autoComplete='current-password'
                required
                minLength={8}
                aria-invalid={Boolean(errors?.password)}
                aria-describedby={errors?.password ? 'password-error' : undefined}
            />
            {errors?.password && <p id='password-error'>{errors.password[0]}</p>}

            {/* In-flight shows busy on the button, not a disabled field — resubmit stays possible. */}
            <button
                type='submit'
                aria-busy={isPending}
            >
                {isPending ? 'Вход…' : 'Войти'}
            </button>
        </form>
    );
}

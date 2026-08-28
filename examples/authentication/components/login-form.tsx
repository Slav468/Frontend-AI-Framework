// UI for the login form lifecycle: native validation -> schema -> mutation.
// Double-submit guarded without disabling (skills/html/forms-and-validation,
// skills/ui/form-ux). Mirrors examples/crud/components/post-form.tsx.
'use client';
import { useActionState } from 'react';
import { loginInput, type LoginInput } from '../schema';
import { useLogin } from '../hooks/use-auth';
import { AuthServiceError } from '../api/auth-service';

type FormState = { errors: Record<string, string[]>; success: boolean } | null;

function toFormState(err: unknown): FormState {
  if (err instanceof AuthServiceError && err.payload.kind === 'validation') {
    return { errors: err.payload.fieldErrors, success: false };
  }
  return { errors: { form: ['Не удалось войти. Проверьте email и пароль.'] }, success: false };
}

export function LoginForm({ onLogin }: { onLogin: () => void }) {
  const login = useLogin();

  async function action(_prev: FormState, formData: FormData): Promise<FormState> {
    const parsed = loginInput.safeParse({
      email: String(formData.get('email') ?? ''),
      password: String(formData.get('password') ?? ''),
    });
    if (!parsed.success) {
      const fieldErrors: Record<string, string[]> = {};
      for (const issue of parsed.error.issues) {
        (fieldErrors[issue.path[0] as string] ??= []).push(issue.message);
      }
      return { errors: fieldErrors, success: false };
    }
    try {
      await login.mutateAsync(parsed.data satisfies LoginInput);
      onLogin();
      return { errors: {}, success: true };
    } catch (e) {
      return toFormState(e);
    }
  }

  const [state, formAction, isPending] = useActionState<FormState, FormData>(action, null);

  return (
    <form action={formAction} noValidate>
      {state?.success && <p role="status">Вход выполнен.</p>}
      {state?.errors.form && <p role="alert">{state.errors.form[0]}</p>}

      <label htmlFor="email">Email</label>
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        required
        aria-invalid={Boolean(state?.errors.email)}
        aria-describedby={state?.errors.email ? 'email-error' : undefined}
      />
      {state?.errors.email && <p id="email-error">{state.errors.email[0]}</p>}

      <label htmlFor="password">Пароль</label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        minLength={8}
        aria-invalid={Boolean(state?.errors.password)}
        aria-describedby={state?.errors.password ? 'password-error' : undefined}
      />
      {state?.errors.password && <p id="password-error">{state.errors.password[0]}</p>}

      {/* In-flight shows busy on the button, not a disabled field — resubmit stays possible. */}
      <button type="submit" aria-busy={isPending}>
        {isPending ? 'Вход…' : 'Войти'}
      </button>
    </form>
  );
}

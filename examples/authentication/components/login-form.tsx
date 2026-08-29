// UI for the login form lifecycle: native validation -> schema -> mutation.
// Double-submit guarded without disabling (skills/html/forms-and-validation,
// skills/ui/form-ux). Mirrors examples/crud/components/post-form.tsx.
import { useState, type FormEvent } from 'react';
import { AuthServiceError, loginInput, type LoginInput } from '../schema';
import { useLogin } from '../hooks/use-auth';

export function LoginForm({ onLogin }: { onLogin: () => void }) {
  const login = useLogin();
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;

    const formData = new FormData(e.currentTarget);
    const parsed = loginInput.safeParse({
      email: String(formData.get('email') ?? ''),
      password: String(formData.get('password') ?? ''),
    });
    if (!parsed.success) {
      const fieldErrors: Record<string, string[]> = {};
      for (const issue of parsed.error.issues) {
        (fieldErrors[issue.path[0] as string] ??= []).push(issue.message);
      }
      setErrors(fieldErrors);
      return;
    }

    setBusy(true);
    try {
      await login.mutateAsync(parsed.data satisfies LoginInput);
      setErrors(null);
      onLogin();
    } catch (err) {
      // Service errors arrive typed (AuthServiceError from ../schema).
      if (err instanceof AuthServiceError && err.payload.kind === 'validation') {
        setErrors(err.payload.fieldErrors);
      } else {
        setErrors({ form: ['Не удалось войти. Проверьте email и пароль.'] });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      {errors?.form && <p role="alert">{errors.form[0]}</p>}

      <label htmlFor="email">Email</label>
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        required
        aria-invalid={Boolean(errors?.email)}
        aria-describedby={errors?.email ? 'email-error' : undefined}
      />
      {errors?.email && <p id="email-error">{errors.email[0]}</p>}

      <label htmlFor="password">Пароль</label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        minLength={8}
        aria-invalid={Boolean(errors?.password)}
        aria-describedby={errors?.password ? 'password-error' : undefined}
      />
      {errors?.password && <p id="password-error">{errors.password[0]}</p>}

      {/* In-flight shows busy on the button, not a disabled field — resubmit stays possible. */}
      <button type="submit" aria-busy={busy}>
        {busy ? 'Вход…' : 'Войти'}
      </button>
    </form>
  );
}

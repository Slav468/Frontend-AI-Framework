// Form lifecycle: native validation → schema → mutation. Double-submit guarded
// without disabling (skills/html/forms-and-validation, skills/ui/form-ux).
import { useState, type FormEvent } from 'react';
import { createPostInput, type PostStatus } from '../schema';
import { useCreatePost } from '../hooks/use-posts';
import { PostsServiceError } from '../api/posts-service';

export function PostForm({ onCreated }: { onCreated: () => void }) {
  const createPost = useCreatePost();
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;

    // 1) Schema validation (cross-field rules live here, not in JSX).
    const formData = new FormData(e.currentTarget);
    const parsed = createPostInput.safeParse({
      title: String(formData.get('title') ?? ''),
      body: String(formData.get('body') ?? ''),
      status: String(formData.get('status') ?? 'draft'),
      authorId: String(formData.get('authorId') ?? ''),
    });
    if (!parsed.success) {
      const fieldErrors: Record<string, string[]> = {};
      for (const issue of parsed.error.issues) {
        (fieldErrors[issue.path[0] as string] ??= []).push(issue.message);
      }
      setErrors(fieldErrors);
      return;
    }

    // 2) Mutation; service errors arrive typed (PostsServiceError).
    setBusy(true);
    try {
      await createPost.mutateAsync(parsed.data);
      setErrors(null);
      onCreated();
    } catch (err) {
      if (err instanceof PostsServiceError && err.payload.kind === 'validation') {
        setErrors(err.payload.fieldErrors);
      } else {
        setErrors({ form: ['Не удалось сохранить. Попробуйте ещё раз.'] });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {errors?.form && <p role="alert">{errors.form[0]}</p>}

      <label htmlFor="title">Заголовок</label>
      <input
        id="title"
        name="title"
        required
        minLength={1}
        maxLength={120}
        autoComplete="off"
        aria-invalid={Boolean(errors?.title)}
        aria-describedby={errors?.title ? 'title-error' : undefined}
      />
      {errors?.title && <p id="title-error">{errors.title[0]}</p>}

      <label htmlFor="body">Текст</label>
      <textarea id="body" name="body" required aria-invalid={Boolean(errors?.body)} />

      <label htmlFor="status">Статус</label>
      <select id="status" name="status" defaultValue="draft">
        {(['draft', 'published'] as PostStatus[]).map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>

      {/* In-flight state on the button, not disabled-after-error — resubmission stays possible. */}
      <button type="submit" aria-busy={busy}>
        {busy ? 'Сохранение…' : 'Сохранить'}
      </button>
    </form>
  );
}
// Form lifecycle: native validation → schema → mutation. Double-submit guarded without disabling.
import { useActionState } from 'react';
import { createPostInput, type PostStatus } from '../schema';
import { useCreatePost } from '../hooks/use-posts';
import { PostsServiceError } from '../api/posts-service';

type FormState = { errors: Record<string, string[]>; success: boolean } | null;

export function PostForm({ onCreated }: { onCreated: () => void }) {
  const createPost = useCreatePost();

  async function action(_prev: FormState, formData: FormData): Promise<FormState> {
    // 1) Schema validation (cross-field rules live here, not in JSX).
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
      return { errors: fieldErrors, success: false };
    }

    // 2) Mutation; service errors arrive typed.
    try {
      await createPost.mutateAsync(parsed.data);
      onCreated();
      return { errors: {}, success: true };
    } catch (e) {
      if (e instanceof PostsServiceError && e.payload.kind === 'validation') {
        return { errors: e.payload.fieldErrors, success: false };
      }
      return { errors: { form: ['Не удалось сохранить. Попробуйте ещё раз.'] }, success: false };
    }
  }

  const [state, formAction, isPending] = useActionState<FormState, FormData>(action, null);

  return (
    <form action={formAction} noValidate={false}>
      {state?.success && <p role="status">Запись создана.</p>}
      {state?.errors.form && <p role="alert">{state.errors.form[0]}</p>}

      <label htmlFor="title">Заголовок</label>
      <input
        id="title"
        name="title"
        required
        minLength={1}
        maxLength={120}
        autoComplete="off"
        aria-invalid={Boolean(state?.errors.title)}
        aria-describedby={state?.errors.title ? 'title-error' : undefined}
      />
      {state?.errors.title && <p id="title-error">{state.errors.title[0]}</p>}

      <label htmlFor="body">Текст</label>
      <textarea id="body" name="body" required aria-invalid={Boolean(state?.errors.body)} />

      <label htmlFor="status">Статус</label>
      <select id="status" name="status" defaultValue="draft">
        {(['draft', 'published'] as PostStatus[]).map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>

      {/* In-flight state, not disabled-after-error — resubmission stays possible. */}
      <button type="submit" aria-busy={isPending}>
        {isPending ? 'Сохранение…' : 'Сохранить'}
      </button>
    </form>
  );
}
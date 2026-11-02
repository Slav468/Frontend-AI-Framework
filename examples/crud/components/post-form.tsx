// Form lifecycle via a React 19 form action: useActionState owns the whole
// submit pipeline (validation -> mutation -> field errors) as one state
// machine. Double-submit is guarded by isPending, not by disabling the button
// (skills/ui/form-ux) — resubmission after an error stays possible.
import { useActionState } from 'react';
import { createPostInput, type PostStatus } from '../schema';
import { useCreatePost } from '../hooks/use-posts';
import { PostsServiceError } from '../api/posts-service';

type FormState = { errors: Record<string, string[]> | null; created: boolean };
const initialFormState: FormState = { errors: null, created: false };

export function PostForm({ onCreated }: { onCreated: () => void }) {
    const createPost = useCreatePost();

    // The action is the single submit handler — React serializes submissions
    // while it is pending, so no hand-rolled `busy` boolean is needed.
    async function submitAction(_prev: FormState, formData: FormData): Promise<FormState> {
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
            return { errors: fieldErrors, created: false };
        }

        // 2) Mutation; service errors arrive typed (PostsServiceError).
        try {
            await createPost.mutateAsync(parsed.data);
            onCreated();
            return { errors: null, created: true };
        } catch (err) {
            if (err instanceof PostsServiceError && err.payload.kind === 'validation') {
                return { errors: err.payload.fieldErrors, created: false };
            }
            return {
                errors: { form: ['Не удалось сохранить. Попробуйте ещё раз.'] },
                created: false,
            };
        }
    }

    const [state, formAction, isPending] = useActionState(submitAction, initialFormState);
    const errors = state.errors;

    return (
        <form action={formAction}>
            {errors?.form && <p role='alert'>{errors.form[0]}</p>}

            <label htmlFor='title'>Заголовок</label>
            <input
                id='title'
                name='title'
                required
                minLength={1}
                maxLength={120}
                autoComplete='off'
                aria-invalid={Boolean(errors?.title)}
                aria-describedby={errors?.title ? 'title-error' : undefined}
            />
            {errors?.title && <p id='title-error'>{errors.title[0]}</p>}

            <label htmlFor='body'>Текст</label>
            <textarea
                id='body'
                name='body'
                required
                aria-invalid={Boolean(errors?.body)}
            />

            <label htmlFor='authorId'>Автор</label>
            <input
                id='authorId'
                name='authorId'
                required
                autoComplete='off'
                aria-invalid={Boolean(errors?.authorId)}
                aria-describedby={errors?.authorId ? 'authorId-error' : undefined}
            />
            {errors?.authorId && <p id='authorId-error'>{errors.authorId[0]}</p>}

            <label htmlFor='status'>Статус</label>
            <select
                id='status'
                name='status'
                defaultValue='draft'
            >
                {(['draft', 'published'] as PostStatus[]).map((s) => (
                    <option
                        key={s}
                        value={s}
                    >
                        {s}
                    </option>
                ))}
            </select>

            {/* In-flight state on the button, not disabled-after-error. */}
            <button
                type='submit'
                aria-busy={isPending}
            >
                {isPending ? 'Сохранение…' : 'Сохранить'}
            </button>
        </form>
    );
}

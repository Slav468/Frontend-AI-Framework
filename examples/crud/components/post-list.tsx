// UI renders the four data states; errors arrive as typed variants, not HTTP codes.
import { usePosts } from '../hooks/use-posts';

export function PostList({ onSelect }: { onSelect: (id: string) => void }) {
    const { data, isPending, isError, error, refetch, isFetching } = usePosts();

    if (isPending) {
        // Skeleton matches the real layout shape — no CLS when data arrives.
        return (
            <ul
                aria-busy='true'
                className='post-list'
            >
                {[0, 1, 2].map((i) => (
                    <li
                        key={i}
                        className='post-list__skeleton'
                    />
                ))}
            </ul>
        );
    }

    if (isError) {
        return (
            <div
                role='alert'
                className='post-list__error'
            >
                <p>Не удалось загрузить записи. Проверьте соединение.</p>
                {error.payload.kind === 'transport' && error.payload.retryable && (
                    <button
                        type='button'
                        onClick={() => void refetch()}
                    >
                        Повторить
                    </button>
                )}
            </div>
        );
    }

    if (data.items.length === 0) {
        // Empty is a state with a next action, not a blank page.
        return (
            <div className='post-list__empty'>
                <p>Записей пока нет.</p>
                <button
                    type='button'
                    onClick={() => onSelect('new')}
                >
                    Создать первую
                </button>
            </div>
        );
    }

    return (
        <ul
            className='post-list'
            aria-busy={isFetching}
        >
            {data.items.map((post) => (
                <li key={post.id}>
                    <button
                        type='button'
                        onClick={() => onSelect(post.id)}
                    >
                        <h3>{post.title}</h3>
                        <p>{post.status}</p>
                    </button>
                </li>
            ))}
        </ul>
    );
}

// The create/update form lives in ./post-form — one component, one job.

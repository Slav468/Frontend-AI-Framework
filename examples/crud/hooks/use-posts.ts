// Data layer: derived keys, invalidation graph, optimistic update with rollback.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PostsServiceError, postsService } from '../api/posts-service';
import { type CreatePostInput, type Post, type UpdatePostInput } from '../schema';

// One key factory per domain — invalidation is nameable, never string-guessed
// (see skills/react/data-fetching).
export const postKeys = {
    all: ['posts'] as const,
    list: ['posts', 'list'] as const,
    detail: (id: string) => [...postKeys.all, 'detail', id] as const,
};

// TError is the service error class — react-query surfaces thrown errors,
// so the UI narrows on error.payload, not on HTTP codes.
export function usePosts() {
    return useQuery<{ items: Post[]; nextCursor: string | null }, PostsServiceError>({
        queryKey: postKeys.list,
        queryFn: ({ signal }) => postsService.list(null, signal),
        // Stale time is a decision: list data is refetched on window focus
        // unless we say otherwise — say otherwise deliberately.
        staleTime: 30_000,
    });
}

export function useCreatePost() {
    const qc = useQueryClient();
    return useMutation<Post, PostsServiceError, CreatePostInput>({
        mutationFn: (input) => postsService.create(input),
        onSuccess: (created) => {
            // A create invalidates the list it appeared in. Detail cache is seeded,
            // not fetched — the server already gave us the entity.
            qc.setQueryData(postKeys.detail(created.id), created);
            void qc.invalidateQueries({ queryKey: postKeys.all });
        },
    });
}

export function useUpdatePost(id: string) {
    const qc = useQueryClient();
    return useMutation<Post, PostsServiceError, UpdatePostInput, { previous: Post | undefined }>({
        mutationFn: (input) => postsService.update(id, input),
        // Optimistic update with explicit rollback — the failed case is designed.
        onMutate: async (input) => {
            await qc.cancelQueries({ queryKey: postKeys.detail(id) });
            const previous = qc.getQueryData<Post>(postKeys.detail(id));
            if (previous) {
                qc.setQueryData<Post>(postKeys.detail(id), { ...previous, ...input });
            }
            return { previous };
        },
        onError: (_error, _input, context) => {
            if (context?.previous) qc.setQueryData(postKeys.detail(id), context.previous);
        },
        onSettled: () => void qc.invalidateQueries({ queryKey: postKeys.all }),
    });
}

export function useDeletePost() {
    const qc = useQueryClient();
    return useMutation<void, PostsServiceError, string>({
        mutationFn: (id) => postsService.remove(id),
        onSuccess: (_data, id) => {
            qc.removeQueries({ queryKey: postKeys.detail(id) });
            void qc.invalidateQueries({ queryKey: postKeys.all });
        },
    });
}

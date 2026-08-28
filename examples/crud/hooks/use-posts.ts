// Data layer: derived keys, invalidation graph, optimistic update with rollback.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { postsService, PostsServiceError } from '../api/posts-service';
import type { CreatePostInput, Post, UpdatePostInput } from '../schema';

// One key factory per domain — invalidation is nameable, never string-guessed
// (see skills/react/data-fetching).
export const postKeys = {
  all: ['posts'] as const,
  list: (cursor: string | null) => [...postKeys.all, 'list', { cursor }] as const,
  detail: (id: string) => [...postKeys.all, 'detail', id] as const,
};

export function usePosts(cursor: string | null = null) {
  return useQuery({
    queryKey: postKeys.list(cursor),
    queryFn: ({ signal }) => postsService.list(cursor, signal),
    // Stale time is a decision: list data is refetched on window focus
    // unless we say otherwise — say otherwise deliberately.
    staleTime: 30_000,
  });
}

export function useCreatePost(cursor: string | null = null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePostInput) => postsService.create(input),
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
  return useMutation({
    mutationFn: (input: UpdatePostInput) => postsService.update(id, input),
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
  return useMutation({
    mutationFn: (id: string) => postsService.remove(id),
    onSuccess: (_data, id) => {
      qc.removeQueries({ queryKey: postKeys.detail(id) });
      void qc.invalidateQueries({ queryKey: postKeys.all });
    },
  });
}

export { PostsServiceError };
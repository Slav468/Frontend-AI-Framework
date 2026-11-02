// Single source of truth: runtime schemas; TS types are derived, never hand-written.
import { z } from 'zod';

export const postStatus = z.enum(['draft', 'published', 'archived']);

export const postSchema = z.object({
    id: z.string().min(1),
    title: z.string().min(1).max(120),
    body: z.string().min(1),
    status: postStatus,
    authorId: z.string().min(1),
    createdAt: z.iso.datetime(),
});

export const createPostInput = postSchema.omit({ id: true, createdAt: true });
export const updatePostInput = createPostInput.partial();

// Inferred types — the API layer imports these, never re-declares them.
export type Post = z.infer<typeof postSchema>;
export type PostStatus = z.infer<typeof postStatus>;
export type CreatePostInput = z.infer<typeof createPostInput>;
export type UpdatePostInput = z.infer<typeof updatePostInput>;

// Rejects anything the backend might add or drift on — parsed at the boundary.
export const postListResponse = z.object({
    items: z.array(postSchema),
    nextCursor: z.string().nullable(),
});

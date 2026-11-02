// The service owns transport, taxonomy and cancellation. Components never see fetch().
import {
    postListResponse,
    postSchema,
    type CreatePostInput,
    type Post,
    type UpdatePostInput,
} from '../schema';

const BASE = '/api/posts';
const TIMEOUT_MS = 10_000;

/** Typed error variants — the only error shape that leaves this module. */
export type PostsError =
    | { kind: 'transport'; retryable: boolean }
    | { kind: 'validation'; fieldErrors: Record<string, string[]> }
    | { kind: 'notFound' }
    | { kind: 'forbidden' };

export class PostsServiceError extends Error {
    constructor(public readonly payload: PostsError) {
        super(`posts service: ${payload.kind}`);
    }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    const signal = init?.signal ?? controller.signal;
    const external = init?.signal;
    const onAbort = () => controller.abort();
    external?.addEventListener('abort', onAbort);

    try {
        const response = await fetch(`${BASE}${path}`, {
            ...init,
            signal,
            headers: { 'Content-Type': 'application/json', ...init?.headers },
            // Transport errors are retryable; 4xx are not (see skills/api/create-api-service).
        });

        if (!response.ok) {
            if (response.status === 404) throw new PostsServiceError({ kind: 'notFound' });
            if (response.status === 403) throw new PostsServiceError({ kind: 'forbidden' });
            if (response.status === 422) {
                const body = (await response.json().catch(() => ({}))) as {
                    errors?: Record<string, string[]>;
                };
                throw new PostsServiceError({ kind: 'validation', fieldErrors: body.errors ?? {} });
            }
            throw new PostsServiceError({ kind: 'transport', retryable: response.status >= 500 });
        }
        return response.json() as Promise<T>;
    } catch (e) {
        if (e instanceof PostsServiceError) throw e;
        throw new PostsServiceError({ kind: 'transport', retryable: true });
    } finally {
        clearTimeout(timer);
        external?.removeEventListener('abort', onAbort);
    }
}

export const postsService = {
    list(cursor: string | null, signal?: AbortSignal) {
        const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : '';
        return request<unknown>(query, { signal }).then((raw) => postListResponse.parse(raw)); // runtime validation at the boundary
    },

    get(id: string, signal?: AbortSignal) {
        return request<unknown>(`/${id}`, { signal }).then((raw) => postSchema.parse(raw));
    },

    async create(input: CreatePostInput, signal?: AbortSignal): Promise<Post> {
        return request<unknown>('', { method: 'POST', body: JSON.stringify(input), signal }).then(
            (raw) => postSchema.parse(raw),
        );
    },

    async update(id: string, input: UpdatePostInput, signal?: AbortSignal): Promise<Post> {
        return request<unknown>(`/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(input),
            signal,
        }).then((raw) => postSchema.parse(raw));
    },

    async remove(id: string, signal?: AbortSignal): Promise<void> {
        await request(`/${id}`, { method: 'DELETE', signal });
    },
};

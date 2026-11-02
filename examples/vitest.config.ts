import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        environment: 'jsdom',
        globals: true,
        setupFiles: ['./vitest.setup.ts'],
        include: ['**/*.test.{ts,tsx}'],
        // 'forks' instead of the default 'threads': jsdom workers under node:worker_threads
        // occasionally never signal exit on CI runners, leaving vitest hanging after tests pass.
        pool: 'forks',
        teardownTimeout: 10_000,
    },
});

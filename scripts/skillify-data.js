// Per-category guidance embedded into collapsed skill deltas.
// Keys = first path segment under skills/.

const CATEGORIES = {
    api: {
        title: 'API integration',
        triggers: [
            'A backend boundary is new or changing: endpoints, services, data fetching, error handling.',
            'An integration needs typed contracts, auth, retries, upload/download or pagination.',
        ],
        checks: [
            'Typed contracts at the boundary — request/response schemas, no raw `any` payloads.',
            'Error normalization: transport vs validation vs business errors are distinguishable.',
            "Base URL, headers and auth follow the project's service pattern (`templates/api/*` / `snippets/api-service.ts`).",
            'Timeouts and `AbortSignal` wiring for long/cancellable requests.',
            'No secrets in client code; sensitive operations stay server-side.',
        ],
        done: ["Contracts typed and validated; error paths exercised for the domain's states."],
    },
    architecture: {
        title: 'Architecture',
        triggers: [
            'A module/feature is extracted, split, moved or has unclear ownership.',
            'Coupling, boundaries or folder structure need a reviewed adjustment.',
        ],
        checks: [
            'Single responsibility per file/module; dependencies point inward, not up.',
            'Coupling is actually reduced, not reshuffled; boundaries are explicit.',
            'Shared code lives in a shared location; no cross-feature imports.',
            'Migration kept minimal and reversible; dead code removed in-scope.',
        ],
        done: ['Boundaries clear, references updated, no new circular/cross-layer imports.'],
    },
    debugging: {
        title: 'Debugging',
        triggers: [
            'A focused bug exists: UI misbehavior, hydration, memory leaks, perf or network issues.',
            'A systematic root-cause pass is required instead of a drive-by patch.',
        ],
        checks: [
            'Reproduce first; isolate the smallest failing case.',
            'Confirm root cause with evidence (profiler, network trace, snapshot) before fixing.',
            'Fix the smallest slice; add a regression guard (test or check).',
        ],
        done: [
            'Reproduction + root cause stated; fix verified to remove the symptom; regression guard added.',
        ],
    },
    markdown: {
        title: 'Markdown',
        triggers: [
            'Creating or repairing `.md` files; rendering is broken (lists, fences, tables, headings).',
        ],
        checks: [
            'Single H1; headings nest without skips; fences labelled and balanced.',
            'Lists/tables consistent; relative links resolve; EOF has a single newline.',
        ],
        done: ['`scripts/mdcheck.js` passes for the edited file(s).'],
    },
    nextjs: {
        title: 'Next.js',
        triggers: [
            'Pages, layouts, route handlers or components in a Next.js (App/Pages Router) project.',
            'Rendering, data-fetching or caching decisions are being made for a route.',
        ],
        checks: [
            "Server/Client boundary is deliberate; `'use client'` only where interactivity/browser APIs require it.",
            'Data fetching matches the route model (SSR/SSG/ISR/streaming); caching used correctly.',
            'SEO metadata, loading/error boundaries and revalidation handled.',
        ],
        done: ['Rendering/caching correct for the route; project build passes.'],
    },
    optimization: {
        title: 'Performance optimization',
        triggers: [
            'A measured performance problem: LCP/CLS/INP, bundle size, re-renders, images, fonts, network.',
        ],
        checks: [
            "Measure before/after with the project's tooling (Lighthouse, profiler, bundle analysis).",
            'Focus on the dominant bottleneck; no speculative optimization.',
            'Ship source-level fixes: images, fonts, code-splitting, caching — only where justified.',
        ],
        done: ['Improvement validated by measurement; no regression elsewhere.'],
    },
    quality: {
        title: 'Quality review',
        triggers: [
            'Reviewing code/UI/tests for correctness, security, accessibility, performance or standards compliance.',
        ],
        checks: [
            'Flag severity + evidence, not preferences; suggest concrete remediation.',
            'Cover trust boundaries, a11y, performance and security dimensions.',
            'Do not edit code during a review task unless explicitly asked.',
        ],
        done: ['Findings prioritized by severity with remediation; no unrelated changes.'],
    },
    react: {
        title: 'React',
        triggers: [
            'Components, hooks, context or state work in a React app.',
            'Re-render/optimization or state-management decisions are being made.',
        ],
        checks: [
            'Component structure matches project conventions; props typed; one component per file.',
            'State as local as possible; derived values computed, not duplicated; Rules of Hooks.',
            'Stable list keys; memoization only where profiling shows a cost.',
        ],
        done: ['Component/hook follows conventions; build/typecheck/tests pass.'],
    },
    scss: {
        title: 'SCSS / styling',
        triggers: ['SCSS/Sass styles, tokens, responsive layout or theming work.'],
        checks: [
            'Design tokens used; no magic values; file/partial architecture respected.',
            'Responsive approach (breakpoints/container queries) and `prefers-reduced-motion` handled.',
            'Focus-visible and interaction states styled consistently.',
        ],
        done: ['Styles follow token/architecture conventions; no style regressions.'],
    },
    typescript: {
        title: 'TypeScript',
        triggers: ['Typed code work where type safety and runtime boundaries matter.'],
        checks: [
            'Explicit typed boundaries (DTOs/contracts); narrow at edges; avoid `any`.',
            'Discriminated unions/nullable handling for states; generics only where they earn use.',
        ],
        done: ['Strict type-check passes; no unsound casts introduced.'],
    },
    testing: {
        title: 'Testing',
        triggers: [
            'Writing or reviewing tests, or deciding what a feature should test.',
            'A test is brittle, asserts implementation details, or a suite is flaky.',
        ],
        checks: [
            'Tests assert user-visible behavior via roles/names, not internals.',
            'Mock at the network/service boundary; error + empty paths covered.',
            'E2E reserved for the critical journeys; selectors are role/label-based and web-first.',
            'Accessibility asserted (axe + keyboard/manual on interactive components).',
        ],
        done: [
            'Tests are green, fast and order-independent; a failing test isolates the broken behavior.',
        ],
    },
    ui: {
        title: 'UI',
        triggers: [
            'UI implementation or review where design consistency, responsive behavior and accessibility matter.',
        ],
        checks: [
            'Design tokens + visual consistency; responsive to mobile; focus visible.',
            'Semantic/accessible markup; `prefers-reduced-motion` respected; all interaction states.',
        ],
        done: [
            'UI passes a11y/responsive/design checks; keyboard + screen-reader verification done.',
        ],
    },
};

const DEFAULT_CAT = {
    title: 'Domain task',
    triggers: ["The task falls under this skill's topic."],
    checks: [
        "Apply the skill's purpose to the smallest in-scope change.",
        'Follow project conventions; reuse existing abstractions before building new ones.',
    ],
    done: ["Change implemented and verified with the project's own checks."],
};

module.exports = { CATEGORIES, DEFAULT_CAT };

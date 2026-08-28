# Snippets

Reusable, focused code snippets (adapted per project). Starting points, not
universal abstractions — match project conventions, dependencies, framework
versions and runtime targets.

## Layout

- API/data layer under `snippets/api/`; React hooks/states under `snippets/react/`;
  Next.js under `snippets/nextjs/`; testing helpers under `snippets/testing/`
  (axe/Playwright/MSW, fetch mocks, render helpers); TypeScript utilities under
  `snippets/typescript/`; SCSS under `snippets/scss/`; generic utils under
  `snippets/utils/`.
- Root-level files are single-purpose standalone examples (`api-service.ts`,
  `react-component.tsx`, `form.tsx`, `table.tsx`, …).

## Usage

- A few snippets assume zod (`api-service.ts`) and `NEXT_PUBLIC_API_URL`
  (`api-service.ts`) — confirm project dependencies before copying.
- Keep snippets small and free of project-specific naming so they stay reusable.

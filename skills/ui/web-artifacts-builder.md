---
name: Web Artifacts Builder
description: Build elaborate multi-file frontend artifacts (React + Tailwind + shadcn/ui) and bundle them into a single self-contained HTML file. Use for complex artifacts with state, routing, or many components — not simple single-file demos.
tier: core
source: anthropics/skills
license: source-available - verify
modified: 2026-10-31
tags:
    - ui
    - react
    - nextjs
category: ui
---

# Web Artifacts Builder

## When To Use

- When the deliverable is a standalone demo/prototype with state, routing or many

## Structure & Props

### Stack default

- React (latest stable) / TypeScript + Vite (dev) + Tailwind CSS + shadcn/ui + Parcel (bundle).

### Workflow

1. Initialize a project (or verify one exists): React + TS + Tailwind + shadcn/ui.
2. Develop the artifact by editing the generated files (split into components,
   hooks, data).
3. Bundle everything into a single HTML with Parcel (+ html-inline) so JS/CSS/deps
   are inlined.
4. Present the bundle file to the user for viewing.
5. Optional: test/visualize (Playwright/Puppeteer) only if needed — avoid upfront

## State & Logic

### Artifact Generation States

```tsx
enum ArtifactState {
    Idle = 'idle',
    Building = 'building',
    Complete = 'complete',
    Error = 'error',
}
```

### Bundle Lifecycle

```tsx
interface BundleState {
    status: 'idle' | 'building' | 'complete' | 'error';
    progress: number;
    message: string;
    error?: Error;
}

const INITIAL_STATE: BundleState = {
    status: 'idle',
    progress: 0,
    message: 'Ready to build',
};

function useBundleBuilder(config: ArtifactConfig) {
    const [state, setState] = useState<BundleState>(INITIAL_STATE);

    const triggerBuild = useCallback(async () => {
        setState({
            status: 'building',
            progress: 0,
            message: 'Initializing build...',
        });

        try {
            // Step 1: Initialize project
            setState((prev) => ({
                ...prev,
                progress: 20,
                message: 'Setting up project...',
            }));
            await initializeProject(config.stack);

            // Step 2: Develop artifacts
            setState((prev) => ({
                ...prev,
                progress: 50,
                message: 'Developing artifacts...',
            }));
            await developArtifacts(config);

            // Step 3: Bundle
            setState((prev) => ({
                ...prev,
                progress: 80,
                message: 'Bundling...',
            }));
            const bundle = await bundleArtifact(config);

            // Step 4: Finalize
            setState({
                status: 'complete',
                progress: 100,
                message: 'Build complete',
            });

            return bundle;
        } catch (error) {
            setState((prev) => ({
                status: 'error',
                progress: prev.progress,
                message: 'Build failed',
                error: error as Error,
            }));
            throw error;
        }
    }, [config]);

    const reset = useCallback(() => setState(INITIAL_STATE), []);

    return { state, triggerBuild, reset };
}
```

## Markup & States

| State        | Description                     | Visual Cue                                                 |
| ------------ | ------------------------------- | ---------------------------------------------------------- |
| **Idle**     | No build configuration provided | Placeholder text, "Select artifact type"                   |
| **Building** | Artifact is being generated     | Spinner, "Building artifact..." progress bar               |
| **Complete** | Bundle ready for download       | Green checkmark, "Build complete" message, download button |
| **Error**    | Build failed                    | Red error message, "Retry" button, error details           |

### State Transitions

| From         | To           | Trigger          | Action                                |
| ------------ | ------------ | ---------------- | ------------------------------------- |
| **Idle**     | **Building** | `triggerBuild()` | Show spinner, disable UI              |
| **Building** | **Complete** | Successful build | Show success message, enable download |
| **Building** | **Error**    | Build failure    | Show error, provide retry option      |
| **Error**    | **Idle**     | `reset()`        | Clear error state, reset form         |

### shadcn/ui setup

- Install required components (`button`, `dialog`, `form`, `table`, …) via the
  shadcn CLI / manual copy.
- Tie forms to React Hook Form + Zod (see `react/create-form`).
- Customize theme via Tailwind tokens (see `tailwind-theme-builder`).
  components — too complex for one hand-written HTML file.
- When a shareable single-file artifact is requested (review, stakeholder demo,
  embedding).

## Checkpoints

- [ ] Components/hooks/data split into real files during development; the bundle
      is a build output, not the source of truth.
- [ ] Bundle opens standalone with no runtime CDN (or CDN use explicitly
      accepted); theme via Tailwind tokens, not copied inline colors.
- [ ] No libraries added beyond the artifact stack without stated need.
- [ ] Project builds from a clean install after artifact generation
- [ ] Anti-slop guard principles applied (distinct palette/type/signature; avoid
      purple gradients, centered-only layouts, uniform corners, Inter-only)
- [ ] shadcn/ui components installed and configured correctly
- [ ] React Hook Form + Zod forms properly tied to components
- [ ] Tailwind theme customized via tokens
- [ ] No `any` types in TypeScript examples
- [ ] Skill documented in skills/README.md

## Done-when

- [ ] The single `bundle.html` renders the full artifact when opened directly
      (no server, no network beyond expected assets), the visual direction passes
      the anti-slop checks, and the source project still builds from a clean
      install.
- [ ] Artifact is self-contained at the end (no external CDN at runtime unless
      expected)
- [ ] Project's real stack matches when inside a repo; artifact stack only used
      for standalone artifacts
- [ ] Dependency policy followed: don't add libs beyond the stack without need.
- [ ] Performance acceptable (bundle generation < 30s typical)
- [ ] Tested with at least 2 different project configurations
- [ ] Documentation updated in skills/README.md
- [ ] core-skills-extract.json updated if new

## Guardrails

- Keep the artifact self-contained at the end (no external CDN at runtime unless
  expected).
- Match the project's real stack when inside a repo; only spin the artifact stack
  for standalone artifacts.
- Follow dependency policy: don't add libs beyond the stack without need.
- [ ] Pull request created and reviewed
- [ ] core-skills-extract.json updated if new
- [ ] Pull request created and reviewed

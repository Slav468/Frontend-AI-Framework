# /init-context

Initialize the project context for a **new / greenfield** project by asking the
user targeted questions until the essential facts are clear, then record them.

## Behavior

1. **Detect greenfield**: no `package.json` (or empty repo). Do NOT guess the stack.
2. **Run the pre-flight survey** from `workflows/development/project-init.md`:
   - Ask the user a **focused set of questions** (one batch, prioritize by impact):
     - Framework & runtime (Next.js / Vite / Astro / plain HTML)
     - Language (TypeScript / JavaScript)
     - Styling approach (Tailwind / CSS Modules / SCSS / CSS-in-JS / plain CSS)
     - Naming methodology (BEM / ITCSS / SMACSS / CUBE / CSS Modules / utility-first)
     - State & data fetching (TanStack Query / RTK / SWR / server components)
     - Forms & validation (react-hook-form+Zod / Formik+Yup / native)
     - Testing (Vitest+TL+Playwright / Jest / Playwright only / none)
     - Folder structure (feature-based / layer-based / hybrid)
     - API layer (typed services / GraphQL / tRPC)
     - Design tokens (yes / no)
   - Ask ≤7 core questions; stop once the essentials are clear.
3. **Record answers** into `context/` fill-in templates:
   - `stack.md` — fill the table + "Methodology choices" section
   - `decisions.md` — create ADR entries for each major choice (framework, styling,
     methodology, state, folder structure)
   - `conventions.md` — naming, exports, component patterns
   - `project-context.md` — product purpose, target audience
4. **Do not invent** what the user did not state — leave those fields blank/"needs human".
5. **Confirm** the recorded plan with the user before proceeding to scaffold.

## Activated by

- `/init-context`
- Use when starting a new project (no repo / empty repo).
- Also triggered automatically when the agent detects a greenfield project.

## Resources

- Survey questions: `workflows/development/project-init.md`
- Context templates: `context/stack.md`, `context/decisions.md`, `context/conventions.md`
- Rules: `policies/context/context-truthfulness.md`, `policies/context/clarify-policy.md`
- Naming methodology: `rules/styling/naming-methodology.md`

## Done-when

- [ ] All survey questions answered (or explicitly skipped)
- [ ] `context/stack.md` fully filled (no `needs human` in core fields)
- [ ] ADR entries created for: framework, language, styling, naming methodology,
      state management, folder structure
- [ ] User confirms the recorded plan
- [ ] Ready to scaffold (`project-init.md` step 2)

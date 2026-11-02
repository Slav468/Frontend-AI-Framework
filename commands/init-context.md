# /init-context

Initialize the project context by combining **auto-detection** with a **focused
interview**. Three phases: script scans the project → agent asks only about
what the script could not detect → user reviews the result.

## Behavior

### Phase 1 — auto-detect (no questions)

1. Run the detector against the project root:

    ```bash
    node <framework>/scripts/detect-context.js <project-root> --deep
    ```

2. It fills, with `detected from:` tags and without overwriting human edits:
    - `stack.md` — framework, language, styling, state, forms, testing, auth,
      package manager, runtime (from `package.json`, lockfiles, `tsconfig.json`)
    - `dependencies.md` — summary header from `package.json`
    - `folder-structure.md` — appended "Auto-detected" section: directory scan
    - `conventions.md` — appended "Auto-detected" section: tsconfig strictness,
      path aliases, ESLint/Prettier/Stylelint/Husky, quality npm scripts
3. Everything it could not detect stays `needs human`.

### Phase 2 — interview (only the gaps)

1. Read the generated files; collect every `needs human` / blank field.
2. Ask the user **only about those gaps** (one batch, ≤7 questions), e.g.:
    - state management, if not present in deps
    - naming methodology (BEM / ITCSS / CSS Modules / utility-first)
    - folder-structure responsibilities ("what lives in `src/features/`?")
    - design tokens (yes / no)
3. Do NOT invent what the user did not state. Record answers with
   `confirmed from: user (<date>)` tags.
4. For major choices (framework, styling, state, folder structure) create ADR
   entries in `context/decisions.md`.

### Phase 3 — review gate

1. Show a summary: which files changed, which facts are still `needs human`.
2. Proceed only after the user approves the recorded context.

## Greenfield vs existing project

- **Greenfield** (no `package.json`): skip Phase 1, go straight to the survey
  (see `workflows/development/project-init.md`) and fill templates manually.
- **Existing project**: full 3-phase flow above.

## Activated by

- `/init-context`
- When the agent is installed into a project and needs its context filled.
- Also triggered automatically when the agent detects unfilled `needs human`
  fields in `context/stack.md` of the working project.

## Resources

- Detector: `scripts/detect-context.js` (`--deep` for Phase 1)
- Survey questions: `workflows/development/project-init.md`
- Context templates: `context/stack.md`, `context/decisions.md`, `context/conventions.md`
- Rules: `policies/context/context-truthfulness.md`, `policies/context/clarify-policy.md`
- Naming methodology: `rules/styling/naming-methodology.md`

## Done-when

- [ ] Phase 1 ran (`--deep`): `stack.md`, `folder-structure.md`,
      `conventions.md` contain auto-detected sections or values
- [ ] Every gap was either asked about (≤7 questions) or explicitly skipped
- [ ] No invented facts: all values carry `detected from:` / `confirmed from:` /
      `needs human` tags
- [ ] ADR entries created for: framework, language, styling, naming
      methodology, state management, folder structure
- [ ] User confirms the recorded context

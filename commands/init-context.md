# /init-context

Initialize the project context for a **new / greenfield** project by asking the
user targeted questions until the essential facts are clear, then record them.

## Behavior

1. Detect greenfield: no `package.json` (or empty repo). Do NOT guess the stack.
2. Ask the user a **focused set of questions** (one batch, prioritize by impact):
   - purpose of the product / who it is for;
   - target framework & language (Next.js vs Vite, TS/JS);
   - styling approach (Tailwind / CSS modules / SCSS / design tokens) if known;
   - state / data-fetching preference if known;
   - forms + validation library if known;
   - package manager + runtime/target;
   - must-have constraints (a11y, performance, browser targets).
   - Ask <6 questions; stop once the essentials are clear.
3. Record answers into `context/` fill-in templates (`stack.md`, `project-context.md`,
   `conventions.md`, `architecture.md`, `api.md`, etc.) — mark fields as provided.
4. Do not invent what the user did not state — leave those fields blank/"needs human".

## Activated by

- `/init-context`
- Use when starting a new project (no repo / empty repo).

## Resources

- Context templates: `context/*.md`
- Rules: `policies/context/context-truthfulness.md`

## Done-when

- Essential facts recorded (or explicitly left for later), nothing invented.

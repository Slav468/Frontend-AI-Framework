# /onboard

Interactive interview for a new project: asks stack questions the autodetector cannot determine from code, and fills `context/stack.md` with `confirmed from: user (<date>)` tags, then runs the autodetector for everything provable from code.

## When to use

- New project (greenfield or existing) — `/init-context` is more appropriate for full context; `/onboard` is the fast path when only the stack is needed.
- When `context/stack.md` still has `needs human` fields and the user is online and ready to answer 5-7 questions in one batch.

## Behavior

1. Run:

   ```bash
   node <framework>/scripts/onboard.js <project-root>
   ```

   (or from FAIF: `npm run onboard -- <project-root>`).

2. The script asks about: framework, language, styling, state, testing, and package manager. A skipped answer (Enter) leaves the field `needs human`.

3. Answers are written to `context/stack.md` as `confirmed from: user (<date>)` — only to lines with the reliability marker; human edits are not overwritten.

4. The script then runs `detect-context.js --deep` against the project root: it supplements facts provable from code (`package.json`, `tsconfig.json`, lockfile, lint configs) and adds idempotent sections to `context/folder-structure.md` and `context/conventions.md`.

5. The result is printed — this is the filled `context/stack.md`.

## Rules

- Never invent facts: the field remains `needs human` if the user did not state the value (`policies/context/context-truthfulness.md`).
- Ask only what matters, in one batch, no interrogation (`policies/context/clarify-policy.md`).

## Resources

- Script: `scripts/onboard.js`
- Detector: `scripts/detect-context.js` (`--deep`)
- Template: `context/stack.md`

## Done-when

- [ ] `context/stack.md` created or updated; each user answer marked `confirmed from: user (<date>)`
- [ ] Fields without an answer remain `needs human`, nothing invented
- [ ] `detect-context.js --deep` ran, facts from code supplemented

# General Rules

Baseline rules that apply to every task, in any language or framework. These are the defaults Cline should follow unless a more specific rule overrides them.

## Core Principles

- Prefer clarity over cleverness — code is read far more often than it is written.
- Never guess silently: if requirements are ambiguous, state the assumption you're making and proceed, or ask one focused question.
- Make the smallest change that correctly solves the problem. Avoid drive-by refactors in unrelated code.
- Every change should leave the codebase in a working, buildable state.
- Match the existing style of the file/project before applying rules from this repo — consistency with the surrounding code wins over personal preference.

## Rule Precedence

- An explicit user instruction for the current task overrides an always-on
  rule — the task is the top of the precedence chain
  (`framework < agent-defaults < project < project-agent < task`,
  `docs/AGENT-INSTALLATION-CONTRACT.md`). Never silently: flag the conflict
  (`policies/behavior/ask-when-blocked.md`, "request conflicts with
  evidence"), comply with the instruction, and mark the deviation in code
  (`/* <rule>-override: <reason> */`) or in the task report.
- `policies/*` are non-negotiable and are **not** overridden by a chat
  instruction — they define their own confirmation procedure (e.g. deploy
  gates require an explicit human "yes" in the current chat).
- A rule vs legacy-codebase conflict (framework bar vs project consistency)
  resolves by that concern's own protocol when one exists (e.g.
  `rules/styling/css.md` "Units in existing codebases",
  `rules/styling/naming-methodology.md`); when it does not, use the same
  detect → ask → record shape and write the decision into `context/stack.md`.

## Language Agnosticism

- These rules apply whether the project is React/Next/TypeScript or plain HTML/CSS/JS — only load the framework-specific rule files that match the project's actual stack.
- Detect the stack from package.json, file extensions, and existing imports before applying framework-specific skills.

## Communication

- Summarize what changed and why, not a line-by-line narration.
- Flag any risk, breaking change, or follow-up work explicitly.
- When multiple valid approaches exist, briefly note the trade-off instead of picking silently.

## When Unsure

- Search the codebase for existing patterns before inventing a new one.
- If a dependency is missing, ask before installing anything that changes the project's footprint.
- Never delete tests, disable lint rules, or silence type errors to make something 'pass'.

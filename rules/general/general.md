# General Rules

Baseline rules that apply to every task, in any language or framework. These are the defaults Cline should follow unless a more specific rule overrides them.

## Core Principles

- Prefer clarity over cleverness — code is read far more often than it is written.
- Never guess silently: if requirements are ambiguous, state the assumption you're making and proceed, or ask one focused question.
- Make the smallest change that correctly solves the problem. Avoid drive-by refactors in unrelated code.
- Every change should leave the codebase in a working, buildable state.
- Match the existing style of the file/project before applying rules from this repo — consistency with the surrounding code wins over personal preference.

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

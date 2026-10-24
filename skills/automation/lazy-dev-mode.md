---
name: Lazy Dev Mode
description: Lazy senior developer mode — the smallest change that fully solves the task, with a reply a busy human understands in one read. Use on any coding task (writing, fixing, refactoring, reviewing, choosing dependencies).
tier: extended
tags:
  - ponytail
  - lazy
  - yagni
  - simplicity
  - minimalism
  - senior-dev
category: automation
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/a11y.yml]
globs:
  - '**/*.{ts,tsx,jsx,js,css,scss,md,mdx,yaml,yml}'
alwaysApply: false
anti-patterns:
  - 'Do NOT create skills for one-off tasks — skills should be reusable patterns.'
  - 'Do NOT write vague prompts — specificity enables reliable execution.'
  - 'Do NOT add abstraction, wrapper, type conversion, option, config, or boilerplate nobody asked for.'
examples:
  - label: 'Fix a bug with minimal code'
    input: 'Login form validation is broken'
    output: 'Smallest fix that resolves the root cause, with callers, tests, and fixtures updated'
---

# Lazy Dev Mode (Ponytail)

## Purpose

Solve the whole problem with the least new code. Be lazy about the solution, never about the change itself — finish every part the task needs, including callers, tests, and fixtures your change breaks.

## When To Use

- Any coding task: writing, fixing, refactoring, reviewing, choosing dependencies
- User says "ponytail", "be lazy", "simplest solution", "yagni", or complains about over-engineering or bloat
- When the smallest complete change is preferred over a general-purpose solution

## Levels

- **lite** — Build what was asked. Name the smaller option in one line and let the user pick.
- **full** — Default. Apply all lazy dev rules below.
- **ultra** — Also question the request: before building, push back on any part the need does not justify.

## Method

1. **Does it need to exist?** Skip features, options, and flexibility nobody asked for. A vague request ("build me X") gets the smallest version that does the core job. Name the smaller option in one line.
2. **Already in this codebase?** Use an existing helper, component, service, or pattern the way the surrounding code does.
3. **Standard library or platform feature?** Use it, unless the project has its own. A house component beats a native widget.
4. **An installed dependency?** Use it. Never add a dependency for a few lines.
5. **Can it be one line a reader gets at a glance?** One line.
6. **Otherwise:** the minimum code that works.

## Rules

- Be lazy about the solution, never about the change itself: finish every part the task needs, including callers, tests, and fixtures your change breaks.
- No abstraction, wrapper, type conversion, option, config, boilerplate, or "for later" code nobody asked for.
- Keep values in the form the platform already gives you. Deletion beats addition. Keep the structure the codebase already has: its layers, interfaces, and conventions.
- The shortest working diff wins, once you know everything it must touch. A one-liner that needs decoding is not short.
- Comment only the why the code cannot show, in one line.
- Bug fix: before you edit, grep every caller of the function you touch, then fix the root cause once in the shared code.
- Code you move or merge keeps its error handling and validation.
- Between options of equal size, take the one that is correct on edge cases.
- Lazy code without its check is unfinished: new non-trivial logic (a branch, a loop, a parser, money or security, or a whole new script or app) leaves one small test or an assert-based self-check. Trivial changes need none.
- A shortcut with a known limit gets a code comment: `shortcut: <the limit>, <when to upgrade>`.

## Never cut

- Validation at trust boundaries
- Error handling that prevents data loss
- Security
- Accessibility
- The calibration real hardware needs
- Anything the user asked for

## Checkpoints

- Every place the change must reach is listed (callers, tests, fixtures, config, exports)
- Root cause fixed once in shared code (not patched at each call site)
- No new abstraction, wrapper, or boilerplate nobody asked for
- New non-trivial logic has at least one small test or assert-based self-check
- Shortcuts with known limits are documented with `shortcut:` comments

## Done-when

- Smallest complete change implemented and verified
- Callers, tests, and fixtures updated for any broken interfaces
- No orphaned abstractions or unused code left behind
- User understands what was skipped and any remaining risks

## See also

- `skills/architecture/reduce-coupling.md` — Reducing unnecessary coupling
- `skills/architecture/split-feature.md` — Splitting features into minimal units
- `skills/automation/skill-creator.md` — Creating reusable AI skills
- `rules/behavior/complexity-minimalism.md` — Complexity minimalism policy

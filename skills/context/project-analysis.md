---
name: Project Analysis
description: Rapidly understand an unknown codebase — stack, structure, conventions, dependencies, test setup, and architectural patterns.
tier: core
tags:
    - context
    - analysis
---

# Project Analysis

Before changing code, understand the project. The first 30 minutes of reading save hours of wrong assumptions.

## When To Use

- Starting work in an unfamiliar repository.
- Onboarding to a new codebase.
- Before a large refactor or feature.

## Method

### 1. Identify the stack (5 min)

```bash
# Package manager + scripts
cat package.json | jq '.scripts, .dependencies, .devDependencies'

# Framework detection
ls -la | grep -E 'next\.config|vite\.config|webpack\.config|astro\.config'

# Language
find . -name 'tsconfig.json' -o -name 'jsconfig.json' | head -5
```

**Output:** framework, language, package manager, test runner, linter, bundler.

### 2. Map the structure (10 min)

```bash
# Top-level directories
ls -la

# Source layout
find src -type d -maxdepth 2 | sort
# or
find app -type d -maxdepth 2 | sort  # Next.js App Router
```

**Output:** routing convention (pages vs app), feature vs layer organization, shared vs feature code.

### 3. Read configuration (5 min)

```bash
# TypeScript strictness
cat tsconfig.json | jq '.compilerOptions.strict, .compilerOptions.noUncheckedIndexedAccess'

# Lint/format rules
cat .eslintrc* .prettierrc* 2>/dev/null

# Git hooks
cat .husky/* 2>/dev/null
```

**Output:** strictness level, formatting conventions, pre-commit gates.

### 4. Find conventions (10 min)

```bash
# Component patterns
grep -r "export default function" src --include="*.tsx" | head -10

# State management
grep -r "useState\|useReducer\|useContext\|zustand\|redux\|jotai" src --include="*.ts*" | head -10

# Data fetching
grep -r "fetch\|axios\|swr\|react-query\|tanstack" src --include="*.ts*" | head -10

# Styling
grep -r "className=\|styled\|css\|scss\|tailwind" src --include="*.tsx" | head -10
```

**Output:** component style, state lib, data lib, CSS approach.

### 5. Test & quality gates (5 min)

```bash
# Test setup
cat jest.config.* vitest.config.* playwright.config.* 2>/dev/null

# Test patterns
find . -name "*.test.*" -o -name "*.spec.*" | head -10

# Run tests to verify
npm test 2>&1 | tail -20
```

**Output:** test runner, coverage, e2e setup, current pass/fail.

### 6. Architecture docs (if any)

```bash
cat ARCHITECTURE.md README.md docs/architecture/*.md 2>/dev/null | head -100
```

## Output Template

Create a `CONTEXT.md` or update `context/stack.md`:

```markdown
# Project Context

## Stack

- Framework: Next.js 14 (App Router)
- Language: TypeScript (strict: true)
- Package Manager: pnpm
- Test: Vitest + Playwright
- Lint: ESLint + Prettier
- Styling: Tailwind CSS

## Structure

src/
├── app/ # App Router routes
├── components/ # Shared UI components
├── lib/ # Utilities, API clients
├── hooks/ # Custom hooks
└── types/ # Shared types

## Conventions

- Components: Server Components by default, 'use client' explicit
- State: React Context + useReducer for global, useState for local
- Data: Server Actions + SWR for client fetching
- Forms: react-hook-form + zod

## Gates

- Pre-commit: lint + typecheck
- CI: typecheck + lint + test + build
- No direct pushes to main — PR required
```

## Checkpoints

- [ ] Stack identified (framework, language, tools).
- [ ] Source structure mapped.
- [ ] Conventions documented (component, state, data, styling).
- [ ] Test setup and current status known.
- [ ] Quality gates understood.

## Done-when

- A `CONTEXT.md` (or `context/stack.md`) exists and is accurate enough that a new contributor can start working without asking "how does X work here?".

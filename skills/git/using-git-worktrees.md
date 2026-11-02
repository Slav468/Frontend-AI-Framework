---
name: Using Git Worktrees
description: Ensure work happens in an isolated workspace. Prefer your platform's native worktree tools. Fall back to manual git worktrees only when no native tool is available.
tier: extended
tags:
    - git
    - worktree
    - isolation
category: git
---

# Using Git Worktrees

## Purpose

Ensure work happens in an isolated workspace. Prefer your platform's native worktree tools. Fall back to manual git worktrees only when no native tool is available.

**Core principle:** Detect existing isolation first. Then use native tools. Then fall back to git. Never fight the harness.

**Announce at start:** "I'm using the using-git-worktrees skill to set up an isolated workspace."

## When To Use

- Need to work on a feature branch without affecting the current working branch
- Multiple branches require active development in parallel
- Working on the same repository with independent local changes
- The platform does not provide native workspace isolation — fall back to git worktrees
- Testing changes without committing or stashing current work

## When NOT To Use

- Single, simple change on a clean branch — no isolation needed
- The platform already provides native workspace isolation — use that instead
- Quick edits where the overhead of worktree management exceeds the benefit

## Method

### Step 0: Detect Existing Isolation

**Before creating anything, check if you are already in an isolated workspace.**

```bash
GIT_DIR=$(cd "$(git rev-parse --git-dir)" 2>/dev/null && pwd -P)
GIT_COMMON=$(cd "$(git rev-parse --git-common-dir)" 2>/dev/null && pwd -P)
BRANCH=$(git branch --show-current)
```

**Submodule guard:** `GIT_DIR != GIT_COMMON` is also true inside git submodules. Before concluding "already in a worktree," verify you are not in a submodule:

```bash
# If this returns a path, you're in a submodule, not a worktree — treat as normal repo
git rev-parse --show-superproject-working-tree 2>/dev/null
```

**If `GIT_DIR != GIT_COMMON` (and not a submodule):** You are already in a linked worktree. Skip to Step 2 (Project Setup). Do NOT create another worktree.

Report with branch state:

- On a branch: "Already in isolated workspace at `<path>` on branch `<name>`."
- Detached HEAD: "Already in isolated workspace at `<path>` (detached HEAD, externally managed). Branch creation needed at finish time."

**If `GIT_DIR == GIT_COMMON` (or in a submodule):** You are in a normal repo checkout.

Has the user already indicated their worktree preference in your instructions? If not, ask for consent before creating a worktree:

> "Would you like me to set up an isolated worktree? It protects your current branch from changes."

Honor any existing declared preference without asking. If the user declines consent, work in place and skip to Step 2.

## Checkpoints

- [ ] Existing isolation detected — verified `GIT_DIR` vs `GIT_COMMON` and confirmed not in a submodule
- [ ] User consent obtained (if no pre-existing preference) before creating a worktree
- [ ] Branch state reported (branch name or detached HEAD)
- [ ] Worktree (or native equivalent) is active and isolated from the main working tree

## Done-when

- Work is being performed in an isolated workspace (worktree or native equivalent)
- The main branch's working tree is unaffected by changes in the worktree
- Branch state is reported to the user
- A cleanup plan is documented for `planning/finishing-a-development-branch.md`

## See also

- `git/resolving-merge-conflicts.md` — resolving conflicts when merging branches
- `planning/finishing-a-development-branch.md` — completing and cleaning up a development branch
- `skills/CONTRACT.md` — the canonical shared process this skill builds on

---
name: resolving-merge-conflicts
description: Resolve Git merge conflicts confidently — understand conflict types, use tools effectively, and apply strategies that preserve intent from both branches.
tier: extended
source: unknown
license: unknown - verify
modified: 2026-10-31
tags: [git, merge-conflicts, version-control, collaboration, rebasing]
categories: [git, development]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,css,scss,json,md}'
alwaysApply: false
anti-patterns:
    - 'Do NOT rush through conflicts — understand both sides before resolving.'
    - 'Do NOT discard changes without verifying intent with the author.'
    - 'Do NOT leave conflict markers — they break builds and confuse reviewers.'
examples:
    - label: 'Resolve conflicting changes to the same function'
      input: 'Branch A refactored function signature; Branch B added new parameter'
      output: "1. git merge --no-commit to see conflicts\n2. Use 'git diff --ours/--theirs' to understand both\n3. Combine: new signature + new parameter\n4. Run tests, commit with clear message"
---

# Resolving Merge Conflicts

## Purpose

Handle Git merge conflicts systematically and confidently. Understand why conflicts occur, use the right tools to visualize and resolve them,
and preserve the intent from both branches.

## When To Use

- Merging long-lived feature branches
- Rebasing onto updated main branch
- Cherry-picking commits across divergent histories
- Collaborative editing of the same files

## Conflict Types

| Type           | Cause                                             | Resolution Strategy               |
| -------------- | ------------------------------------------------- | --------------------------------- |
| **Content**    | Same lines changed differently                    | Manual merge, combine logic       |
| **Structural** | File moved/renamed + modified                     | Track history, apply both         |
| **Semantic**   | Changes that work individually but break together | Run tests, verify behavior        |
| **Binary**     | Images, compiled assets                           | Choose one, re-generate if needed |

## Resolution Workflow

### 1. Pause and Understand

```bash
git status                    # See conflicted files
git diff --name-only --diff-filter=U
```

### 2. Visualize Differences

```bash
git diff --ours              # Your branch changes
git diff --theirs            # Incoming branch changes
git diff --base              # Common ancestor (with merge.conflictstyle=diff3)
```

### 3. Use Tools

```bash
git mergetool                # Opens configured tool (VS Code, vimdiff, etc.)
code .                       # VS Code has excellent built-in merge editor
```

### 4. Resolve with Intent

- **Keep both** — Combine changes if compatible
- **Choose one** — If mutually exclusive, pick based on recency/authority
- **Rewrite** — Sometimes a better solution emerges from the conflict

### 5. Verify

```bash
npm test                     # Run tests
npm run build                # Ensure compiles
git add <resolved-files>
git commit                   # Or git rebase --continue
```

## VS Code Merge Editor Tips

- **Accept Current/Incoming/Both** — Quick actions per conflict
- **Compare view** — Side-by-side with base
- **Inlay hints** — See who changed what inline

## Advanced Scenarios

### Rebase Conflicts (Repeated)

```bash
git rebase main
# Conflict → resolve → git rebase --continue
# Use 'git rerere' to remember resolutions
git config --global rerere.enabled true
```

### Cherry-pick Conflicts

```bash
git cherry-pick <commit>
# Resolve → git cherry-pick --continue
```

## Anti-patterns

- Do NOT rush through conflicts — understand both sides before resolving
- Do NOT discard changes without verifying intent with the author
- Do NOT leave conflict markers (`<<<<<<<`, `=======`, `>>>>>>>`) — they break builds
- Do NOT force push after resolving shared branch conflicts without team coordination

## Checkpoints

- [ ] All conflict markers (<<<<<<<, =======, >>>>>>>) are removed
- [ ] Both branches' intended changes are preserved
- [ ] Resolved code compiles/transpiles without errors
- [ ] Tests pass for the merged code
- [ ] Linting and type-checking pass
- [ ] No logic was accidentally dropped or duplicated

## Done-when

- Working tree is clean — no conflict markers remain
- All tests pass
- Build succeeds
- Changes from both branches are correctly integrated
- Code is committed and pushed (or PR updated)

## Combines With

- `git/rebase` for rebasing workflows
- `git/git` for general Git workflows
- `git/cherry-pick` for selective commit application
- `behavior/review-cycle` for conflict resolution in code review

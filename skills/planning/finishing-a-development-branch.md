---
name: Finishing a Development Branch
description: Verify tests → Detect environment → Present options → Execute choice → Clean up. Complete a development branch with proper verification and cleanup.
tier: extended
tags:
    - git
    - branch
    - workflow
    - completion
category: git
---

# Finishing a Development Branch

## Purpose

**Core principle:** Verify tests → Detect environment → Present options → Execute choice → Clean up.

**Announce at start:** "I'm using the finishing-a-development-branch skill to complete this work."

## When To Use

- A feature branch or worktree has been fully developed and is ready to complete
- All implementation work on the branch is finished and committed
- Merging changes back to the base branch after review
- Cleaning up worktrees and deleting merged branches
- The user has asked to finish or discard work on a development branch

## When NOT To Use

- Active development is still in progress — keep working in the branch
- Tests are still failing — fix before completing
- Only a small fix is needed — the full completion flow may be overkill

## Method

### Step 1: Verify Tests

Run the project's full test suite (`npm test` / `cargo test` / `pytest` / `go test ./...`).

**If tests fail**, report the failures and stop — the menu comes after a green suite:

```text
Tests failing (<N> failures). Must fix before completing:

[Show failures]
```

**If tests pass:** continue to Step 2.

### Step 2: Detect Environment

```bash
GIT_DIR=$(cd "$(git rev-parse --git-dir)" 2>/dev/null && pwd -P)
GIT_COMMON=$(cd "$(git rev-parse --git-common-dir)" 2>/dev/null && pwd -P)
# Capture now, while still inside the workspace — Step 5 changes directory
# before cleanup (Step 6) needs this value
WORKTREE_PATH=$(git rev-parse --show-toplevel)
```

This determines which menu to show and how cleanup works:

- **GIT_DIR == GIT_COMMON** (normal repo): Standard 3 options — No worktree to clean up
- **GIT_DIR != GIT_COMMON, named branch**: Standard 3 options — Provenance-based (see Step 6)
- **GIT_DIR != GIT_COMMON, detached HEAD**: Reduced 2 options (no merge) — Externally managed — leave in place

### Step 3: Determine Base Branch

The base branch is whatever this work forked from — usually named in the plan, the conversation, or the branch's upstream. If it is not already known, ask: "This branch
split from <your best guess> - is that correct?" Confirm before merging: merging into the wrong base is expensive to undo.

### Step 6: Cleanup Workspace

**Runs for Option 1 and confirmed discards.** Options 2 and 3 always preserve the worktree. Both callers have already changed directory to the main repo root — worktree
removal must run from outside the worktree — and use the `GIT_DIR`/`GIT_COMMON`/`WORKTREE_PATH` values captured in Step 2, from before that directory change.

**If `GIT_DIR == GIT_COMMON`:** Normal repo, no worktree to clean up. Done.

**If `WORKTREE_PATH` is under `.worktrees/` or `worktrees/`:** Superpowers created this worktree — we own cleanup:

```bash
git worktree remove "$WORKTREE_PATH"
git worktree prune  # Self-healing: clean up any stale registrations
```

**If removal is refused** (`contains modified or untracked files`): the worktree holds files that exist
nowhere else — uncommitted plans, notes, or scratch work. Never `--force` on your own initiative. Show your human partner what is at stake and ask:

```bash
git -C "$WORKTREE_PATH" status --porcelain -uall
```

```text
Worktree removal refused — these files were never committed:

1. Commit them to <branch> before cleanup
2. Move them into <main repo root>
3. Delete them (unrecoverable)

Which?
```

Carry out the choice, then remove the worktree.

**Otherwise:** The host environment owns this workspace — leave it in place. If your platform provides a workspace-exit tool, use it.

### If your human partner asks to discard the work

This path exists only as a response to an explicit request to throw the work away. Confirm first:

```text
This will permanently delete:
- Branch <name>
- All commits: <commit-list>
- Worktree at <path>

Type 'discard' to confirm.
```

Wait for that exact confirmation. When it arrives:

```bash
MAIN_ROOT=$(git -C "$(git rev-parse --git-common-dir)/.." rev-parse --show-toplevel)
cd "$MAIN_ROOT"
```

Then clean up the worktree (Step 6) and force-delete the branch:

```bash
git branch -D <feature-branch>
```

Otherwise: The host environment owns this workspace — leave it in place. If your platform provides a workspace-exit tool, use it.

### Option 1: Merge Locally

```bash
# Get main repo root for CWD safety
MAIN_ROOT=$(git -C "$(git rev-parse --git-common-dir)/.." rev-parse --show-toplevel)
cd "$MAIN_ROOT"

# Merge first — verify success before removing anything
git checkout <base-branch>
git pull
git merge <feature-branch>

# Verify tests on merged result
<test command>
```

If tests fail on the merged result: stop, leave the worktree and branch in place, and investigate — nothing has been pushed, so the merge is local and recoverable.

Once the merged result is green: clean up the worktree (Step 6), then delete the branch:

```bash
git branch -d <feature-branch>
```

## Checkpoints

- [ ] Full test suite passes before any merge or cleanup
- [ ] Base branch is identified and confirmed with the user
- [ ] Merge executed from the main repo root (CWD safety verified)
- [ ] Tests pass on the merged result before worktree removal
- [ ] Worktree cleaned up (removed + pruned) when owned by this session
- [ ] Branch deleted after successful merge — no dangling references
- [ ] Discard path only triggered on explicit user confirmation

## Done-when

- Branch changes are merged into the correct base branch (or discarded on explicit request)
- Full test suite passes on the merged result
- Worktree is cleaned up (removed and pruned) if one was used
- Feature branch is deleted (unless it needs further work)
- User is briefed on what was merged, the branch state, and any remaining worktrees

## See also

- `git/using-git-worktrees.md` — setting up and using git worktrees for isolation
- `skills/CONTRACT.md` — the canonical shared process this skill builds on

---
name: Git Rebase & History Hygiene
description: Rebase, squash, fixup, amend and conflict resolution — safely rewriting your own unpushed history and merging without data loss.
tier: core
tags:
    - git
    - rebase
    - merge
    - history
---

# Git Rebase & History Hygiene

Applies on top of `skills/git/git.md` when the task touches history: rebasing onto `main`, squashing noise, fixing up commits, amending messages, or resolving merge
conflicts. The golden rules come from `standards/git/git.md` and `rules/general/git.md` — this skill is the hands-on sequence.

## When To Use

- Your feature branch drifted behind `main` and needs rebase before merge.
- A commit has a messy message, missing file, or needs splitting — fixup/amend before pushing.
- A merge or rebase produced conflicts that must be resolved without losing work.
- You need to squash several of your own unpushed commits into one clean commit.

Never apply these steps to history already pushed to `main` or a shared branch without explicit instruction (`rules/general/git.md`, `policies/git/git-policy.md`).

## Method

### 1. Rebase your branch onto an up-to-date `main`

```bash
git checkout main
git pull --ff-only
git checkout feat/your-branch
git rebase main
```

If conflicts arise, see step 4. After a successful rebase, force-push only your own branch with `--force-with-lease` (never `--force`):

```bash
git push --force-with-lease origin feat/your-branch
```

### 2. Squash noise into one clean commit

Interactive rebase over your own unpushed commits:

```bash
git rebase -i main
```

In the editor, mark all but the first commit as `fixup` (absorb into the previous, drop its message) or `squash` (keep and edit the combined message). Reorder only to
group related changes; never reorder commits that touch the same lines in a way that changes semantics.

### 3. Fix up the last commit

Forgot a file or need a message tweak on your own unpushed HEAD:

```bash
# add the missing file, then absorb into HEAD without editing the message
git add <missing-file>
git commit --fixup HEAD
git rebase -i --autosquash main
```

Or simply `git commit --amend` to adjust the message or contents of the last commit — only if it is not yet pushed.

### 4. Resolve rebase/merge conflicts

When `git rebase` or `git merge` stops:

1. `git status` — list unmerged files.
2. Open each file, resolve conflict markers (`<<<<<<<`, `=======`, `>>>>>>>`) keeping the correct intent.
3. `git add <resolved-file>` — stage the resolution.
4. `git rebase --continue` (or `git merge --continue`) — do not `git commit` manually mid-rebase.
5. If stuck, `git rebase --abort` returns you to the pre-rebase state; nothing is lost.

After conflicts are resolved and the rebase completes, run the project's checks before force-pushing your branch.

### 5. Safety boundaries

- Rebase/amend/fixup **only your own, unpushed commits**. Pushed-to-shared history is rewritten only with explicit instruction and `--force-with-lease` on your own
  branch.
- Never force-push to `main` or any shared branch.
- Before rewriting, confirm no one else has based work on your branch (`git branch --contains <commit>`).
- Secrets in history are a credential leak: rotate the secret, then rewrite history — do not merely delete the file (`standards/git/git.md` req. 5).

## Examples

### Bad — blanket force-push, mixed commits

```bash
# NEVER: rewrites shared history, destroys others' work
git push --force origin main

# NEVER: refactor + feature in one commit, vague message
git commit -m "stuff"
```

### Good — rebase own branch, fixup, force-with-lease

```bash
git checkout main && git pull --ff-only
git checkout feat/add-validation
git rebase main
# resolve any conflicts, then:
git add .
git commit --fixup HEAD
git rebase -i --autosquash main
git push --force-with-lease origin feat/add-validation
```

## Checkpoints

- [ ] Rebasing/amending only your own unpushed commits.
- [ ] `--force-with-lease` used, never plain `--force`, never on `main`/shared.
- [ ] Conflicts resolved with `git rebase --continue`, not manual mid-rebase commits.
- [ ] `git rebase --abort` available as the escape hatch before continuing.
- [ ] Project suite green after rebase; force-push only after checks pass.

## Done-when

- History on your branch is linear and conventional, conflicts are resolved, the suite is green, and the branch is pushed with `--force-with-lease` (or merged via
  `workflows/release/pull-request.md`).

## See also

- `skills/git/git.md` — the base git workflow this delta extends.
- `standards/git/git.md` — verifiable commit/branch/PR conventions.
- `rules/general/git.md` — commit hygiene and safety rules.
- `workflows/release/pull-request.md` — opening the PR after history is clean.

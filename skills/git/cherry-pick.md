---
name: Cherry-pick & Hotfix Branches
description: >-
    Safely move individual commits between branches — cherry-pick for hotfixes,
    backports, and rescuing work from abandoned branches — without rewriting shared history.
tags:
    - git
    - cherry-pick
    - hotfix
tier: extended
---

# Cherry-pick & Hotfix Branches

Sometimes a commit belongs on a different branch than where it landed: a fix on
`main` that must be backported to a release branch, or useful work stranded on
an abandoned feature branch. Cherry-pick moves individual commits without
rewriting shared history.

## When To Use

- A fix landed on `main` and must be backported to a release branch.
- A commit belongs on a different feature branch than where it was made.
- Rescuing useful commits from an abandoned or stale branch.

## When NOT To Use

- Rewriting your own unpushed branch history — use `skills/git/rebase.md`.
- Moving shared or pushed history without explicit instruction —
  `rules/general/git.md` forbids rewriting shared history.

## Method

### 1. Identify the commit

`git log --oneline` to find the exact SHA of the commit to move. Confirm it is
a non-merge commit (cherry-picking merge commits is unsupported).

### 2. Checkout the target branch

`git checkout <target-branch>` and ensure it is up to date:
`git pull --ff-only`. Cherry-picking onto a stale branch guarantees conflicts.

### 3. Cherry-pick

`git cherry-pick <sha>`. If conflicts arise: `git status` lists unmerged files,
edit each to resolve, `git add <resolved-file>`, then
`git cherry-pick --continue` — do not make a manual commit mid-cherry-pick.

### 4. Verify

Run the project's checks on the target branch. The cherry-picked change must
pass tests there too — a fix that works on `main` may fail on an older release
branch.

### 5. Push and open a PR

Push the target branch and open a PR referencing the original commit
(`workflows/release/pull-request.md`).

### Example

```bash
# Backport fix abc1234 from main to release/v1.2
git checkout release/v1.2
git pull --ff-only
git cherry-pick abc1234
# resolve conflicts if prompted, then:
git push origin release/v1.2
# open PR against release/v1.2
```

### Safety boundaries

- Cherry-pick individual non-merge commits only — never a merge commit.
- Do not cherry-pick onto `main` or a shared branch without explicit instruction.
- If conflicts are unsafe or the change brings regressions,
  `git cherry-pick --abort` restores the pre-cherry-pick state.

## Checkpoints

- The exact SHA is identified before cherry-picking.
- Target branch is up to date before starting.
- Conflicts resolved with `git cherry-pick --continue`, not manual commits mid-cherry-pick.
- `git cherry-pick --abort` used as the escape hatch if conflicts are unsafe.
- Project suite green on the target branch after cherry-pick.

## Done-when

- The commit is applied to the target branch, checks pass, and a PR is opened
  (or the change is landed per project policy).

## See also

- `skills/git/rebase.md` — rebase and fixup for cleaning up your own branch.
- `skills/git/git.md` — base git workflow and safety rules.
- `workflows/release/pull-request.md` — opening the PR after the cherry-pick.

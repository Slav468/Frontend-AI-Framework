---
name: Git Workflow
description: Hands-on git workflow — inspect repo state, follow commit/branch conventions, commit/rebase/merge/PR mechanics, pre-commit and pre-PR validation, diff review and report.
tier: core
tags:
    - git
    - workflow
---

# Git Workflow

Apply this delta on top of `skills/CONTRACT.md` whenever the task produces a
commit, branch, rebase/merge or pull request. The contract's eight steps stay
fixed; this file states only what changes for git work. Guardrails live in
`standards/git/git.md`, `rules/general/git.md` and `policies/git/*` — this
skill is the hands-on sequence that applies them.

## When To Use

- Committing a change, cutting a branch, rebasing, merging, or opening a PR.
- A review question about history: message format, branch naming, what
  belongs in one commit.

## Method

1. **Inspect the repository state first.** Run `git status --porcelain`,
   `git log --oneline -10` and `git diff` (plus `--staged`) before touching
   anything; note the current branch, its upstream and any in-flight work.
   When continuing a task, read `context/task-state.md` first — the
   checkpoint, not memory, says where things stand.
2. **Confirm the default branch before the first branch/commit.** The framework
   default is `main` (`policies/git/commit-policy.md`); a host that still has
   git's `master` is renamed, never kept alongside. Detect, don't assume:
   `git symbolic-ref refs/remotes/origin/HEAD`, else `git branch -r`,
   else the local branches. If none of these resolves it (fresh repo, no
   remote, no branches yet) — **ask once**: "Which is the default branch —
   `main` or `master`?" with `main` as the default. Record the answer so the question is
   never asked twice; every later step cuts branches and targets PRs at the
   confirmed name.
3. **Identify the conventions actually in force.** Read
   `standards/git/git.md`, `rules/general/git.md` and
   `policies/git/commit-policy.md`, then confirm against practice:
   `git log --oneline` shows the real message style and branch names, and the
   observed convention wins over an invented one. Baseline: Conventional
   Commits — `type(scope): subject`, imperative mood, ≤ 72 chars, breaking
   changes marked.
4. **Reuse what already exists.** Check `git branch -a` and open PRs before
   creating a branch; put the work on an existing branch or remote when it
   belongs there. Reuse the project's own hooks and scripts (`.githooks/`,
   husky, lint-staged, `npm test`) instead of re-implementing checks.
5. **Define the smallest reviewable change.** One logical change per commit;
   decide up front which files it spans, how many commits, the branch name
   (`feat/…`, `fix/…`, `chore/…` cut from the up-to-date default branch), and
   whether the operation is additive (merge) or history-rewriting
   (rebase/amend). State what is explicitly out of scope before the first
   `git add`.

    **Task-branch decomposition.** For a task with logical parts: one branch
    for the whole task, one commit per part, PR at the end —
    `branch-per-task + commit-per-part + PR-at-end`. Create the branch first,
    split the task into reviewable parts, land each part as its own commit
    (gates before the commit), push the branch only when the whole task is
    done, then open the PR via `workflows/release/pull-request.md`.
    Never push half a task to the default branch, never squash distinct parts
    into one commit.

6. **Implement mechanically and conservatively.**
    - Stage explicitly — paths, not a blanket `git add -A` — and re-read the
      staged diff before writing the message.
    - Rebase or amend only your own unpushed commits; never rewrite history
      that is already shared (`policies/git/git-policy.md`,
      `rules/general/git.md`).
    - Force-push only `--force-with-lease`, only to your own branch, and only
      on explicit instruction.
    - The message states intent and why, not a restatement of the diff.
7. **Validate before the commit lands.** Run the project's own checks scoped
   to the change — build/lint/typecheck/tests — plus every configured
   pre-commit hook; a failing hook is a blocker, not a nuisance. Before
   opening the PR, walk `checklists/before-commit.md` and
   `checklists/before-pr.md`: full suite green, no secrets or debug
   leftovers, self-review of the diff done.
8. **Review the diff like a stranger.** `git diff` / `git show` line by line:
   no unrelated changes, no secrets or `.env` values, no generated artifacts,
   no debug output; the commit message matches what the diff actually does;
   manifest and lockfile move together when dependencies change.
9. **Report state, not intention.** Which branch, which commit SHAs, what was
   verified and how (command + result), what remains risky — labelled
   `confirmed` / `inferred` / `assumed` per the contract. Propose the natural
   next step (push, open the PR via `workflows/release/pull-request.md`) or
   say there is none.

## Checkpoints

- History stays readable: conventional messages, one logical change per
  commit, no mixed refactor+feature, no secrets or generated files ever
  committed.
- Shared history untouched without explicit instruction; no force-push to
  shared or default branches.
- Pre-commit checks and the pre-PR checklist actually ran — their output, not
  an assumption, backs the report.

## Done-when

- Commits follow `standards/git/git.md`, the local suite is green, the diff
  was read end to end, and the report names the branch, the SHAs and the
  verification performed.

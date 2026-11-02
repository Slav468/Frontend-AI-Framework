# Agent hooks

`scripts/hook-pre-commit.js` prints the rules that apply to the files in your
commit: the triggers that scored, the policies, rules, skills and commands they
pull in, and the context files worth reading. It runs on the one moment that
happens anyway.

It does not block. A hook you can `--no-verify` away, and one that fails on a
rule the reader has not read, both teach by repetition — which is not teaching.

## Enable

```bash
git config core.hooksPath .githooks
```

That setting lives in your local git config, not in the repository, so it has to
be set once per clone. Nothing in the repo can set it for you: a `postinstall`
would fire in every project that installs this framework, which is not what
installing content should do.

## What it prints, and one thing worth knowing

For a commit touching `docs/`:

```text
  pre-commit — 1 file(s); rules in play for this change:
    triggers : react, markdown, git
    policies: markdown/markdown-policy, git/commit-policy, …
    rules:    general/markdown, frontend/react, …
    skills:   markdown/format-markdown, …
    read      context/project, …
```

Everything under `triggers:` is guaranteed to have contributed the lines beneath
it. Triggers that scored but were not selected are listed separately, marked
`scored … (not selected)`, so a trigger with no policy beneath it reads as an
unselected candidate rather than a lost rule.

The task text the hook sends matters more than it looks. For the same file:

| task text                           | `markdown` selected | `markdown/markdown-policy` in output |
| ----------------------------------- | ------------------- | ------------------------------------ |
| `review the changes in this commit` | no                  | **no**                               |
| `edit docs/MODULE-AUDIT.md`         | yes                 | yes                                  |

The trigger scores identically either way, but the policy reaches the output only
for the second phrasing. So the hook names the changed paths in the task. A generic
sentence would print fourteen policies and silently omit the one governing the file
being committed — a list long enough to look complete, which is the part that makes
it dangerous.

Before this split the hook printed `candidateTriggers` — up to eight triggers that
merely scored. `markdown` appeared there as a candidate while its policy was
absent, so the omission read as a lost rule rather than an unselected trigger. The
list and the contents disagreed, and the list looked authoritative.

## If you invoke it by hand

```bash
sh .githooks/pre-commit          # uses whatever is currently staged
```

It exits 0 in every case, including when the router cannot answer. A hook that
can wedge a commit is a hook that gets removed.

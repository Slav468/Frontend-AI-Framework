---
name: Command Execution Policy
description: Pass arguments as arguments. A shell parses its command line, so any text interpolated into one is code; `shell: true` turns task text and file paths into an
execution surface.
tier: extended
tags:
  - security
  - process
---

# Command Execution Policy

`spawnSync(cmd, args)` treats every element of `args` as data. `spawnSync(cmd,
{shell: true})` with anything interpolated into `cmd` treats it as source code
for a command interpreter. The difference is the whole point.

## Never interpolate into a shell command

- No `shell: true` with a variable, a path, a task string, a branch name, a
  commit message, or anything read from a file or an environment variable.
- No backticks, `$(...)`, pipes, `;`, `&&` or redirects passed as data.

Task text is the worst offender and the easiest to miss: a task like "run tests
for src/login.js; then deploy" becomes two commands instead of one odd filename.

## The correct form

```js
spawnSync(process.execPath, [scriptPath, "--cwd", dir, task], { encoding: "utf8" });
```

Each value stays one argument. A path with a space, a quote or a semicolon is
just a string, and there is nothing for the shell to interpret.

## When a shell is genuinely required

Some tools only ship a shell wrapper. Then the argument is not trusted input and
must be escaped by a real library, never by hand: `shell-quote` for POSIX,
`@npmcli/powershell-escape` for PowerShell. Hand-rolled quoting is where these
bugs come from.

## Enforcement

`scripts/security-audit.js` reports `SHELL_TRUE_REVIEW` for any `child_process`
call using `shell: true` outside the one sanctioned caller
(`scripts/runtime.js`, which spawns with an argument vector). The rule is
registered against this file in `config/audit-rules-v1.json`.

A finding here is a review request, not an automatic failure: a wrapper that
only ever runs a fixed command with no interpolation is acceptable, and the
audit cannot prove otherwise by reading one line.

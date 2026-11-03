# Technology Versions — Sources of Truth

Applies **always**, to every task that involves installing, upgrading or using a
dependency, runtime or toolchain. The agent must never guess versions.

## Priority order for version decisions

1. **User instruction in the task** — an explicit "use Tailwind 3" or "on Node
   20" overrides everything else for that task.
2. **The project's `package.json`** (and lockfile) — the installed versions are
   the default source of truth for an existing project. Check before writing
   version-sensitive code: `npm ls <pkg> --depth=0` or read `package.json`.
3. **`context/stack.md`** — decisions locked at project start (framework
   choice, methodology, pinned versions).
4. **Latest stable** — only for a greenfield project (nothing to read) when the
   user has not specified versions. Do not proactively upgrade an existing
   project to latest stable.

## Installing a dependency

- Never install `pkg@X.Y.Z` from memory — a hardcoded version in the install
  command is a guess. The only source for a pinned install is the user's
  explicit instruction or `context/stack.md` (Versions policy).
- No version specified → install **without a specifier** (`npm install
  tailwindcss`): the package manager resolves latest stable; you do not pick
  the number.

- Immediately after installing, read the resolved version from
  `package.json`/lockfile and treat **that** — not the version you "know" — as
  the installed one; run `node scripts/detect-context.js` (or re-check) so
  `context/stack.md` reflects reality before writing version-sensitive code.

## Hard rules

- Never invent a version or assume a capability: before using an API introduced
  in version X, verify the project actually has version X or newer.
- Never mix major versions: if the project pins Tailwind 3, do not suggest
  Tailwind 4 syntax (and vice versa) — follow the installed major.
- Version-gated rules exist for this reason: `rules/frontend/react-19.md` vs
  `react-18.md`. Pick the delta file that matches the installed version, not
  the newest one.
- If the requested version conflicts with the installed one, surface the
  conflict and ask — do not silently upgrade or downgrade.
- Record the resolved policy in `context/stack.md` (`Versions policy` row:
  `follow package.json` / `pinned by user (<versions>)` / `latest stable`).

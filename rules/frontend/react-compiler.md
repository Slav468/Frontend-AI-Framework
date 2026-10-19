# React Compiler Rules

These rules apply **only when React Compiler is active in the project**. Do not
apply them to projects without it.

## Gates (check before applying)

Check whether React Compiler is active via `package.json` and the build config:

- `babel-plugin-react-compiler` or `react-compiler` is in `devDependencies`
  **and** wired into the config (e.g. `reactCompiler: true` in
  `@vitejs/plugin-react`, a Babel plugin, or `compiler` in the Vite config), or
- the project explicitly declares that it uses React Compiler.

If there is no compiler — **skip this file** and follow the classic
`react.md`/`hooks.md` (manual memoization with `useMemo`/`useCallback`/
`React.memo`).

## When the compiler is active

- Memoization happens automatically at compile time. **Do not overuse**
  `useMemo`/`useCallback`/`React.memo` — the compiler memoizes for you; do not
  wrap values "just in case".
- Obey the Rules of React (determinism, pure render): the compiler only
  optimizes code that complies with them.
- No side effects in the component body.
- `key` for lists remains mandatory — stable and unique.
- Manual memoization **remains justified** for patterns the compiler optimizes
  poorly: object mutation during render, unstable identity, external
  (non-React) dependencies, rare edge cases.

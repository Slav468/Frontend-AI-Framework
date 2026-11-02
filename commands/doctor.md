# /doctor

Verify that the installed framework copy in this project is intact and current.

## Behavior

1. Run the doctor script: `npm run doctor` (or `node scripts/doctor.js <adapterDir>`).
2. Read the report:
    - **OK** — the install matches its `agent-version.json` stamp; nothing to do.
    - **DRIFT DETECTED** — list each drifted layer and re-install with
      `npm run install:agent -- <adapter>` (the adapter is printed in the report).
3. If no stamp exists at all, the framework was never installed here — say so
   and offer `npm run install:agent -- <cline|cursor|codex|claude|gemini|copilot>`.
4. Do not "fix" drift by hand-editing installed files; reinstalling is the only
   supported path (hand edits are exactly what the doctor detects).

## Done-when

- Doctor ran, its verdict (healthy / drifted / not installed) is reported,
  and a concrete follow-up command is given when it is not healthy.

# Unified FAIF CLI

`faif-cli.js` is a thin developer-experience dispatcher. It does not introduce another execution engine or router.

Available commands:

```text
faif doctor
faif agent list
faif agent current
faif agent use <agent>
faif install <agent> [--global | --cwd=<project> | --both]
faif trace --project=<project> --run-id=<run-id>
faif replay --project=<project> --run-id=<run-id>
faif benchmark --check
faif graph --query trigger:behavior   # query the committed project map
faif graph                            # regenerate docs/PROJECT-GRAPH.json + PROJECT-MAP.md
faif report --project=<project> --run-id=<run-id>
faif bundle --project=<project> --run-id=<run-id>
faif repro --project=<project> --run-id=<run-id>
faif integrity --project=<project> --check
faif runtime --project=<project> --task="..."
```

`faif` itself is exposed by the `bin` field of `package.json`: `npm link` in the
FAIF repository (or a global install) puts the dispatcher on PATH for every
project, so a project can be set up without running npm scripts from the
framework checkout. `faif install <agent>` delegates to
`scripts/install-agent.js` with the same flags, and a project install also
provisions `<project>/config/agent-registry-v1.json` — see
`docs/AGENT-INSTALLATION-CONTRACT.md`.

Agent commands are project-scoped: pass `--project=<project>` or run the CLI from the project root. `faif agent list` shows registered agents with the selected flag;
`faif agent use <agent>` sets the project active agent; `faif agent current` prints the selection or `not selected`.

The CLI delegates to existing canonical scripts. A missing external coding-agent remains an explicit host configuration problem; the CLI never fabricates agent execution.

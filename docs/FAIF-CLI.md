# Unified FAIF CLI

`faif-cli.js` is a thin developer-experience dispatcher. It does not introduce another execution engine or router.

Available commands:

```text
faif doctor
faif agent list
faif agent current
faif agent use <agent>
faif trace --project=<project> --run-id=<run-id>
faif replay --project=<project> --run-id=<run-id>
faif benchmark --check
faif report --project=<project> --run-id=<run-id>
faif bundle --project=<project> --run-id=<run-id>
faif repro --project=<project> --run-id=<run-id>
faif integrity --project=<project> --check
faif runtime --project=<project> --task="..."
```

Agent commands are project-scoped: pass `--project=<project>` or run the CLI from the project root. `faif agent list` shows registered agents with the selected flag; `faif agent use <agent>` sets the project active agent; `faif agent current` prints the selection or `not selected`.

The CLI delegates to existing canonical scripts. A missing external coding-agent remains an explicit host configuration problem; the CLI never fabricates agent execution.

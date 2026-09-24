# Unified FAIF CLI

`faif-cli.js` is a thin developer-experience dispatcher. It does not introduce another execution engine or router.

Available commands:

```text
faif doctor
faif trace --project=<project> --run-id=<run-id>
faif replay --project=<project> --run-id=<run-id>
faif benchmark --check
faif report --project=<project> --run-id=<run-id>
faif bundle --project=<project> --run-id=<run-id>
faif repro --project=<project> --run-id=<run-id>
faif integrity --project=<project> --check
faif runtime --project=<project> --task="..."
```

The CLI delegates to existing canonical scripts. A missing external coding-agent remains an explicit host configuration problem; the CLI never fabricates agent execution.

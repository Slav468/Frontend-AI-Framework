# Folder Structure Context

Document the actual repository structure and responsibility of each major directory.

## Fill-in template

```txt
<root>/
├── app/ (or src/)      # routing / entry
├── components/         # shared UI (truly reusable)
├── features/<name>/    # feature-scoped: api/, components/, hooks/, views/, utils/
├── hooks/              # shared hooks
├── utils/              # shared helpers
├── styles/             # global styles, design tokens
└── types/              # shared types
```

- Note deviation from this template if the repo differs.
- Each major dir → one line on its responsibility.

## Referenced by

- Command: `/analyze-project`
- Policies: `policies/architecture/architecture-policy.md`

---

> Sourcing: confirmed from the actual directory tree; note deviations from template.

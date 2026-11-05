# Language Index

FAIF documentation is bilingual. The core framework layer (rules, skills, policies,
triggers, commands) is primarily in **Russian (RU)**; the agent-facing layer
(AGENTS.md, llms.txt, llms-full.txt, CONTRIBUTING.md, USAGE.en.md) is in
**English (EN)**.

This index helps contributors and AI agents find documents in their preferred
language. It is not exhaustive — 699 of 806 `.md` files contain Russian text.

---

## English (EN) — core and agent-facing

| Document | Scope |
|----------|-------|
| [AGENTS.md](./../AGENTS.md) | How AI agents navigate, change and validate this repository |
| [llms.txt](./../llms.txt) | Curated LLM-optimized documentation index |
| [llms-full.txt](./../llms-full.txt) | Expanded index of the full repository surface |
| [CONTRIBUTING.md](./../CONTRIBUTING.md) | Where a change belongs, branch/commit/release rules |
| [USAGE.en.md](./USAGE.en.md) | Full usage guide (English) |
| [CODE_OF_CONDUCT.md](./../CODE_OF_CONDUCT.md) | Code of conduct |
| [LICENSE](./../LICENSE) | License |

## Russian (RU) — content layer

| Document | Scope |
|----------|-------|
| [README.md](./../README.md) | Project overview, quick start, layer inventory |
| [USAGE.md](./USAGE.md) | Full usage guide (Russian) |
| [CHANGELOG.md](./../CHANGELOG.md) | Release history |
| [ARCHITECTURE-FULL-AUDIT.md](./archive/ARCHITECTURE-FULL-AUDIT.md) | Full architecture audit |
| [THIRD_PARTY_NOTICES.md](./../THIRD_PARTY_NOTICES.md) | Third-party notices |

## How language is determined

A file is considered **Russian** if it contains Cyrillic characters in its body
text (not just in code samples or links). A file is considered **English**
otherwise. Mixed-language files are listed under their primary language.

## Contributing rule

When adding a new document:

1. Write it in **one language only** — do not mix RU and EN in the same file.
2. Indicate the language in the first heading, e.g. `# Заголовок (RU)` or
   `# Title (EN)`.
3. If translating an existing document, create a parallel file with the
   language suffix (`_en.md` or `_ru.md`) and cross-link from the original.
4. Update `docs/LANGUAGE-INDEX.md` if the document is significant.

## Related

- [CONTRIBUTING.md](./../CONTRIBUTING.md) — where a change belongs
- [docs/README.md](./README.md) — documentation index

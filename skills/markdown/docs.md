---
name: Markdown Documentation
description: >-
    Write useful technical documentation — user guides, tutorials, API references,
    and READMEs — with clear audience, purpose, examples, prerequisites, and next
    steps. Pairs with skills/markdown/format-markdown.md (syntax) and
    skills/markdown/structure.md (document structure).
tags:
    - markdown
    - documentation
tier: extended
---

# Markdown Documentation

Good documentation answers a specific question for a specific reader. Before
writing, decide who the audience is and what they should be able to do after
reading. Then follow the doc type's canonical shape, lead with the answer, and
provide copy-pasteable examples.

## When To Use

- Writing a new docs page, README, tutorial, or API reference.
- Auditing existing docs for gaps, outdated examples, or missing sections.
- Onboarding contributors who need clear, copy-pasteable examples.

## When NOT To Use

- Pure formatting fixes (fences, spacing, lists, tables) — use
  `skills/markdown/format-markdown.md` instead.
- Document structure (H1, heading hierarchy, frontmatter, TOC, anchors) — use
  `skills/markdown/structure.md` instead.

## Method

### 1. Define audience and purpose

State who is reading and what they should achieve in the first paragraph.
Examples: "New contributors setting up the repo," "Users integrating the API."

### 2. Follow the doc type template

| Doc type      | Canonical sections                                           |
| ------------- | ------------------------------------------------------------ |
| User guide    | Purpose → Prerequisites → Steps → Troubleshooting → See also |
| Tutorial      | Goal → Prerequisites → Step-by-step → Verify → Next steps    |
| API reference | Endpoint → Method → Request → Response → Errors → Example    |
| README        | Title → Badges → Description → Install → Usage → License     |

### 3. Lead with the answer

Put the key takeaway or the main procedure above the fold. Secondary context
goes later; don't bury the lead.

### 4. Include copy-pasteable examples

Every code block should run as-is. Fence every block with a language; never
use indented code blocks. Prefer complete, minimal examples over snippets.

### 5. Add prerequisites and next steps

Tell the reader what they need before starting (installations, accounts,
prior knowledge) and where to go after finishing (related docs, next task).

### 6. Run the completeness checklist

- Purpose and audience stated in the first paragraph.
- One H1; headings nest without skips (see `skills/markdown/structure.md`).
- Every code block fenced with a language and copy-pasteable.
- Prerequisites and next steps present.
- All internal links resolve.
- File ends with exactly one newline.

### Example doc skeleton

````markdown
# Integrating the API

## Purpose

Send events to the analytics endpoint from a frontend application.

## Audience

Frontend developers integrating the analytics SDK.

## Prerequisites

- Node.js 18+
- An API key from the dashboard

## Steps

1. Install the package:

    ```bash
    npm install @example/analytics
    ```

2. Initialize the client:

    ```ts
    import { Analytics } from '@example/analytics';
    const analytics = new Analytics({ apiKey: 'YOUR_KEY' });
    ```

3. Send an event:

    ```ts
    analytics.track('button_clicked', { button: 'checkout' });
    ```

## See also

- [API reference](../api/reference.md)
- [Troubleshooting](./troubleshooting.md)

```

## Checkpoints

- Audience and purpose are clear from the first paragraph.
- Exactly one `#` H1; heading levels ascend without skips.
- Every code block is fenced with a language; no indented blocks.
- Prerequisites and next steps are present.
- All internal links resolve to existing files.
- File ends with exactly one newline.

## Done-when

- Documentation is complete for its intended audience, examples are verified,
  and `npm run validate` passes on the edited file.

## See also

- `skills/markdown/format-markdown.md` — syntax and formatting rules.
- `skills/markdown/structure.md` — document structure and navigation.
- `docs/markdown-style.md` — project style guide.
```
````

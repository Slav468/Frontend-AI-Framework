---
name: doc-coauthoring
description: Collaborative document authoring — structure, draft, review, and refine documents with AI assistance while maintaining human control over content and intent.
tier: extended
source: anthropics/skills
license: source-available - verify
modified: 2026-10-31
tags: [documents, collaboration, writing, editing, coauthoring, review]
categories: [documents, writing, collaboration]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
    - '**/*.{md,mdx,txt,docx}'
alwaysApply: false
anti-patterns:
    - 'Do NOT let AI write the final version without human review.'
    - 'Do NOT skip structure phase — outline before drafting.'
    - 'Do NOT accept suggestions that change the intended meaning.'
examples:
    - label: 'Co-author a technical specification'
      input: 'Rough notes on API requirements'
      output: 'Structured spec with clear sections, reviewed and refined iteratively'
---

# Document Co-Authoring

## Purpose

Collaboratively create high-quality documents with AI assistance while maintaining human authorship and control.
AI helps with structure, drafting, editing, and refinement — the human provides intent, expertise, and final approval.

## When To Use

- Technical specifications and RFCs
- Project proposals and plans
- Documentation and guides
- Reports and white papers
- Any document requiring clarity and precision

## Co-Authoring Workflow

### 1. Clarify Intent (Human Leads)

- What is the document's purpose?
- Who is the audience?
- What outcome should it drive?
- What are the key messages?

### 2. Structure Together

```txt
AI: "Based on your goals, here's a proposed outline:
1. Executive Summary
2. Problem Statement
3. Proposed Solution
   2.1 Architecture
   2.2 API Design
   2.3 Data Model
4. Implementation Plan
5. Risks & Mitigations
6. Success Metrics

Should we adjust any section?"
```

### 3. Draft Iteratively (Section by Section)

- Human provides key points/bullet for a section
- AI expands into prose
- Human reviews, edits, approves
- Move to next section

### 4. Review & Refine

- **Clarity pass** — Simplify language, remove jargon
- **Completeness pass** — Check against outline, fill gaps
- **Consistency pass** — Terminology, formatting, tone
- **Actionability pass** — Clear next steps, owners, dates

### 5. Final Polish

- Formatting consistency
- Cross-references work
- Executive summary matches detail
- Ready for intended audience

## AI Roles in Co-Authoring

| Role           | AI Does                                   | Human Does                            |
| -------------- | ----------------------------------------- | ------------------------------------- |
| **Structurer** | Propose outlines, organize ideas          | Approve/modify structure              |
| **Drafter**    | Expand bullets to prose, suggest phrasing | Provide key points, approve drafts    |
| **Editor**     | Fix grammar, improve flow, suggest cuts   | Accept/reject changes, maintain voice |
| **Critic**     | Find gaps, contradictions, unclear parts  | Resolve issues, make decisions        |
| **Formatter**  | Apply consistent styles, TOC, references  | Verify final output                   |

## Best Practices

- **One section at a time** — Don't generate entire doc in one shot
- **Explicit checkpoints** — "Review section 2 before I continue"
- **Version control** — Track changes, can revert
- **Separate content from style** — Focus on substance first
- **Human owns the 'why'** — AI handles the 'how'

## Anti-patterns

- Do NOT let AI write the final version without human review
- Do NOT skip structure phase — outline before drafting
- Do NOT accept suggestions that change the intended meaning
- Do NOT use AI for fact-checking without verification
- Do NOT lose your voice — AI should amplify, not replace

## Checkpoints

- [ ] Document purpose and audience are clarified before writing
- [ ] Outline is reviewed and approved by human collaborator
- [ ] Each section is drafted and reviewed before moving to the next
- [ ] Clarity, completeness, and consistency passes are applied
- [ ] Cross-references are verified to work
- [ ] Executive summary matches the detailed content

## Done-when

- Document passes all review passes (clarity, completeness, consistency, actionability)
- Human collaborator approves the final version
- Document is formatted consistently and ready for the intended audience

## Combines With

- `markdown/docs` for Markdown document workflows
- `documents/docx` for Word document output
- `planning/writing-plans` for planning documents
- `planning/copywriting` for persuasive writing

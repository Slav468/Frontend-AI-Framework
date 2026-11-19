---
name: doc-coauthoring
description: Co-author documents with AI assistance while the human keeps authorship — clarify intent, agree the outline, draft section by section, then run explicit review passes. Use for specs, RFCs, proposals and guides.
tier: extended
tags: [documents, collaboration, writing, editing, coauthoring, review]
categories: [documents, writing, collaboration]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
  - '**/*.{md,mdx,txt,docx}'
alwaysApply: false
anti-patterns:
  - 'Do NOT generate the whole document in one shot — sections reviewed one
     at a time is what keeps the author in control.'
  - 'Do NOT draft before the outline is approved — structure changes after
     drafting cost ten times the effort.'
  - 'Do NOT let a suggestion silently change the intended meaning — edits
     that alter claims go back to the author, not into the text.'
examples:
  - label: 'Technical specification from rough notes'
    input: 'Bullet notes on API requirements'
    output: 'Outline approved, sections drafted and reviewed one by one,
      consistent terminology, ready for review'
---

# Document Co-Authoring

## Purpose

Produce high-quality documents in a human-led, AI-assisted loop: the human
owns intent, expertise and approval; the assistant contributes structure,
drafting, editing and gap-finding. Control stays with the author throughout.

## When To Use

- Technical specifications and RFCs
- Project proposals, plans and reports
- Documentation and guides
- Any document where clarity and precision matter

## Method

1. **Clarify intent before anything else.** Purpose, audience, desired
   outcome and key messages — stated by the author, echoed back for
   confirmation.
2. **Agree the outline, then freeze it.** The assistant proposes structure;
   the author edits and approves. Drafting starts only on an approved
   outline.
3. **Draft one section at a time.** Author gives the key points for a
   section; the assistant expands them to prose; the author reviews and
   approves before the next section begins. Explicit checkpoints, not a
   continuous stream.
4. **Run named review passes.** Clarity (cut jargon), completeness (check
   against the outline), consistency (terminology, tone, formatting),
   actionability (next steps, owners). One pass at a time, in that order.
5. **Finish with polish and verification.** Cross-references resolve, the
   summary still matches the detail, formatting is uniform; the author gives
   the final approval.

## Checkpoints

- [ ] Purpose and audience confirmed by the author before drafting
- [ ] Outline reviewed and approved before the first section
- [ ] Every section reviewed before the next one starts
- [ ] Four review passes completed and visible in history
- [ ] Cross-references verified working

## Done-when

- All review passes are done and the author has approved the final version
- The document is formatted consistently and ready for its audience
- The author recognises the text as theirs — amplified, not replaced

## See also

- `skills/documents/docx.md` — producing the Word deliverable
- `planning/writing-plans` — planning documents
- `planning/copywriting` — persuasive writing

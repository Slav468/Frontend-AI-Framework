---
name: Accessibility Testing
description: Verify accessibility mechanically (axe/Lighthouse) and manually (keyboard-only, screen reader, zoom) — one does not substitute for the other.
tier: core
tags:
    - accessibility
    - testing
category: accessibility
allowed-tools: [browser-use, cline]
composes: [rules/*/a11y.yml]
requires: [rules/*/keyboard.yml]
anti-patterns:
    - Do NOT rely on automated tools alone — axe/Lighthouse catch ~30-40% of barriers; manual testing is essential for focus traps, screen reader issues, and logical reading order
    - Do NOT run axe and claim WCAG compliance — automated tools cannot detect logical reading order, meaningful announcements, or focus management
    - Do NOT skip screen reader testing — some barriers are only detectable with assistive technology (NVDA, VoiceOver, TalkBack)
    - Do NOT ignore keyboard-only testing — unplug the mouse and tab through the entire flow to verify focus management
    - Do NOT forget reduced-motion testing — enable prefers-reduced-motion in OS settings to catch vestibular triggers
---

# Accessibility Testing

Verifies accessibility mechanically (axe/Lighthouse) and manually (keyboard-only, screen reader, zoom) — one does not substitute for the other.

## When To Use

- When evaluating accessibility of existing UI components
- Before releasing new components or features
- During code reviews for UI changes
- As part of Definition of Done for accessibility-focused tasks

## Checkpoints

- [ ] Automated axe scan passes with no critical violations
- [ ] Manual keyboard-only navigation works without getting stuck
- [ ] Screen reader can announce all meaningful content and interactive elements
- [ ] Color contrast ratio meets WCAG AA for all text and UI components
- [ ] Focus order is logical and follows DOM order
- [ ] Reduced-motion mode gracefully degrades animations

## Procedure

1. Run automated accessibility scan with axe/Lighthouse
2. Review automated report for known issues and false positives
3. Perform manual keyboard-only navigation (tab through entire flow)
4. Test with screen reader (NVDA, VoiceOver, or TalkBack)
5. Verify color contrast meets WCAG AA standards
6. Check focus management and logical reading order
7. Test with reduced-motion settings enabled
8. Document findings and track resolution

## Done-when

- [ ] Automated axe scan passes with no critical violations
- [ ] Manual keyboard navigation works without getting stuck
- [ ] Screen reader can announce all meaningful content and interactive elements
- [ ] Color contrast ratio meets WCAG AA for all text and UI components
- [ ] Focus order is logical and follows DOM order
- [ ] Reduced-motion mode gracefully degrades animations without breaking functionality
- [ ] Findings from automated scan are addressed or explicitly accepted

## Guardrails

- DO NOT rely on automated tools alone — they catch ~30-40% of barriers; manual testing is essential
- DO perform screen reader testing with actual assistive technology before claiming WCAG compliance
- DO unplug the mouse and tab through the entire flow to verify keyboard-only access
- DO NOT run axe and claim WCAG compliance — automated tools cannot detect logical reading order, meaningful announcements, or focus management
- DO test with OS reduced-motion settings enabled to catch vestibular triggers
- DO NOT skip keyboard-only testing — some barriers are only detectable without a mouse
- DO document all findings and track resolution status in your issue tracker

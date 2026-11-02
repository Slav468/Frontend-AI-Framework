---
name: Mobile Accessibility
description: >-
    Make touch interfaces accessible on mobile devices — touch target size, spacing,
    orientation, text scaling, voice control, and reduced motion — verified on real
    devices and emulators.
tier: extended
tags:
    - accessibility
    - mobile
category: accessibility
allowed-tools: [browser-use, cline]
composes: [rules/*/a11y.yml]
requires: [rules/*/touch.yml]
anti-patterns:
    - Do NOT use touch targets smaller than 44×44 CSS pixels without a compelling reason — WCAG 2.1 2.5.5 requires this minimum
    - Do NOT lock orientation unless absolutely essential — users should be able to rotate their device
    - Do NOT rely on px units for font sizes — use rem/em to respect system scaling up to 200%
    - Do NOT provide visible labels that don't match accessible names for voice control — "Tap Submit" must read "Submit"
    - Do NOT skip testing on real devices — desktop emulators cannot fully substitute for mobile screen reader verification
---

# Mobile Accessibility

Mobile users navigate by touch and rely on platform screen readers (VoiceOver,
TalkBack). Accessibility that passes on desktop can still fail on a phone: touch
targets too small, text that doesn't scale, orientation locked, or visible labels
that don't match accessible names for voice commands.

## When To Use

- Building or auditing mobile web views and PWAs.
- Touch targets feel too small or too close together.
- Users report issues with screen readers on mobile (VoiceOver, TalkBack).

## When NOT To Use

- Desktop-only keyboard / screen-reader issues — use `skills/accessibility/implementation.md`.
- Automated contrast and label checks — use `skills/accessibility/testing.md`.

## Method

### 1. Touch targets

Every interactive element must be at least **44×44 CSS px** (WCAG 2.1 2.5.5)
with at least **8 px spacing** between adjacent targets. Icons alone rarely
meet this — pair them with visible text or increase the hit area.

### 2. Orientation

Do not lock portrait/landscape unless it is essential (e.g. a bank check
deposit). Content must reflow and remain usable when the device rotates.

### 3. Text scaling

Respect system font-size settings up to **200%**. Avoid fixed `px` font sizes
that break layout when the user enlarges text; use `rem`/`em` and flexible
containers.

### 4. Voice control

Visible labels must match accessible names so voice commands ("Tap Submit")
work. If a button shows "Save" but its accessible name is "btn-1", voice
control cannot activate it.

### 5. Verify on device

Test on a real device or emulator with VoiceOver (iOS) and TalkBack (Android)
— desktop axe results do not substitute for mobile screen-reader verification.

### Example

```tsx
// Good — adequate touch target with matching accessible name
<button
  aria-label="Submit"
  style={{ minWidth: 44, minHeight: 44 }}
>
  Submit
</button>

// Bad — tiny icon button, no accessible name
<button style={{ width: 20, height: 20 }} onClick={onClick} />
```

## Checkpoints

- All touch targets ≥ 44×44 CSS px with adequate spacing between them.
- Page reflows correctly in both portrait and landscape orientation.
- Text scales with system settings up to 200% without overlap or clipping.
- Accessible names match visible labels for voice control.
- Tested on mobile with at least one screen reader (VoiceOver / TalkBack).

## Done-when

- The mobile interface is operable via touch and screen reader on a real device
  or emulator; findings are severity-rated per `skills/quality/accessibility-review.md`.

## See also

- `skills/accessibility/implementation.md` — semantic HTML and ARIA foundations.
- `skills/accessibility/testing.md` — automated + manual verification.

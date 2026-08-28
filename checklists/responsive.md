# Checklist: Responsive Design

Responsive-layout checklist
(details: `rules/styling/responsive.md`, `skills/ui/responsive-review`).

## Layout

- [ ] Mobile-first: base styles for small screens, enhanced with
      `min-width` queries from the shared breakpoint scale.
- [ ] No horizontal overflow at any supported width — including with the
      longest realistic content (long words, URLs, big numbers).
- [ ] Content reflows in sensible order; hierarchy preserved at every
      breakpoint; layout holds with zero items, one item, and many items.
- [ ] Images/media sized to containers with correct aspect ratios
      (`object-fit` deliberate).

## Touch & input

- [ ] Tap targets ≥ ~44×44px with ≥8px separation on touch devices.
- [ ] No hover-only affordances — hover has a touch/focus equivalent.
- [ ] On-screen keyboard doesn't cover the focused input; visual viewport
      handled on input screens.

## Scaling & testing

- [ ] rem-based sizing; layout functional at 200% browser zoom (WCAG
      reflow).
- [ ] Verified on a real device matrix or emulator (not a resized desktop
      window), in both orientations.

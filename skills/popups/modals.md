---
name: Popups & Modals
description: Building accessible popup, modal, and overlay components for frontend applications. Covers keyboard navigation, focus trapping, ARIA patterns, and responsive behavior.
tier: extended
tags:
    - popup
    - modal
    - overlay
    - accessibility
    - a11y
category: interaction
composes: [rules/*/a11y.yml]
requires: [rules/*/keyboard.yml]
anti-patterns:
    - 'Do NOT trap focus without a way to escape (ESC key).'
    - 'Do NOT modals without proper ARIA roles and labels.'
    - 'Do NOT open multiple modals simultaneously without clear dismissal.'
---

# Popups & Modals

## Overview

Build accessible popup, modal, and overlay components for frontend applications. This skill covers keyboard navigation,
focus trapping, ARIA patterns, and responsive behavior to ensure modals are usable by all users including those using assistive technology.

## When To Use

- Adding a new modal or popup to a frontend project
- Auditing existing modal accessibility
- Fixing focus trap issues
- Designing modal patterns for dashboards, forms, or content display
- Ensuring compliance with accessibility standards

## Modal Patterns

### Confirmation Modal

Use for critical actions that need user confirmation:

```html
<Modal>
    <ModalTitle>Delete item?</ModalTitle>
    <ModalActions>
        <button>Cancel</button>
        <button destructive>Delete</button>
    </ModalActions>
</Modal>
```

### Content Modal

Use for displaying images, forms, or additional content:

```html
<Modal>
    <ModalCloseButton />
    <ModalContent>
        <img
            src="image.jpg"
            alt="Description"
        />
    </ModalContent>
</Modal>
```

### Form Modal

Use for inline editing or new item creation:

```html
<Modal>
    <form>
        <input placeholder="Name" />
        <textarea placeholder="Description" />
        <button type="submit">Save</button>
    </form>
</Modal>
```

## Accessibility Requirements

### ARIA Roles

- Use `role="dialog"` for modal windows
- Use `role="alertdialog"` for critical alerts
- Use `aria-modal="true"` on the modal container
- Use `aria-labelledby` to reference the modal title

### Keyboard Navigation

- ESC key must close the modal
- Focus must be trapped within the modal
- Focus must return to the trigger element when closing
- Tab must cycle through focusable elements inside the modal only

## Checkpoints

- [ ] Modal closes on ESC key
- [ ] Focus is trapped within the modal
- [ ] Focus returns to trigger on close
- [ ] ARIA roles and labels are present
- [ ] Modal is announced by screen readers
- [ ] No multiple modals open simultaneously without clear dismissal

## Done-when

- Modal component is fully accessible (WCAG compliant)
- Keyboard navigation works correctly
- Focus management is implemented
- ARIA attributes are correctly applied

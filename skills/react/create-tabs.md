---
name: Create Tabs
description: Build accessible tabs — proper ARIA tablist semantics, keyboard navigation, URL-synced selection and lazy content — not styled buttons pretending to be tabs.
tags:
    - react
    - a11y
tier: extended
---

# Create Tabs

Tabs are a semantics problem wearing a styling problem's clothes. The ARIA
pattern, keyboard map and URL state matter more than the underline.

## When To Use

- Tabbed navigation within a page (panels swapped in place) is built or
  fixed.

## Method

1. **Real tab semantics**: container `role="tablist"`, buttons
   `role="tab"` + `aria-selected` + `aria-controls`, panels
   `role="tabpanel"` + labelled by their tab. Screen readers navigate tabs
   as tabs only if the roles are right.
2. **Keyboard map from the ARIA pattern**: arrows move between tabs (roving
   `tabindex`), Home/End jump, Tab moves out of the tablist into the panel.
   Click-only tabs are broken by definition.
3. **Selection in the URL** when tabs are navigation-like (`?tab=billing`):
   deep links, back button, and refresh land on the right tab. Ephemeral
   in-component state loses all three.
4. **Content strategy**: lazy-render panels on first activation (heavy
   panels don't pay for unvisited tabs), keep mounted after (preserve form
   state) unless memory demands otherwise — decide per tab group.
5. **Not-tabs**: if the tabs navigate between routes, they're links —
   style them as navigation with `aria-current`, don't fake panels.
6. **Activation mode is a choice**: automatic activation (arrow moves and
   selects) for cheap panels; manual activation (arrows move focus,
   Enter/Space selects) when panels are expensive to render — declare which
   one the group uses and keep it uniform.

## Checkpoints

- ARIA roles + roving tabindex + arrow keys implemented and tested.
- URL-synced selection (if navigation-like); lazy-mount strategy explicit.
- Activation mode (automatic/manual) deliberate and consistent per group.

## Done-when

- Keyboard-only traversal works (arrows, Tab out, focus ring visible), a
  deep link opens the right tab, and panels behave per the mount strategy.

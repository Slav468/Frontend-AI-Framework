# Playbooks

Scenario libraries for recurring product and engineering builds. Each playbook is
self-contained: it names the scenario's purpose, specifics, pitfalls and how it
runs. The generic skeleton below is shared by all playbooks.

## Canonical skeleton

Every playbook runs the same lifecycle, parameterized by its scenario specifics:

1. **Discovery** — inspect existing architecture; find reusable components,
   hooks, services, types; identify data ownership, functional states, edge cases
   and the a11y/security/perf/SEO constraints that apply.
2. **Design** — define feature boundaries, state ownership, API and domain
   contracts, component composition, validation/error behavior, and the test
   strategy.
3. **Implementation** — build the smallest coherent vertical slice; reuse
   conventions; separate business logic from presentation; implement loading/
   empty/error/success states; preserve responsive and accessible behavior; avoid
   unrelated refactoring.
4. **Verification** — functional behavior, TypeScript safety, lint/build/test,
   accessibility, responsive behavior, error handling, security boundaries,
   performance impact.
5. **Final review** — duplication, hidden coupling, unnecessary abstraction,
   accidental behavior changes, unnecessary dependencies, missing edge cases,
   unrelated modifications.

## Using a playbook

- Load the playbook for the scenario, the matching trigger's rules/skills, and
  `workflows/feature-development.md` for step-level process.
- The playbook's "Scenario specifics" and "Common pitfalls" override the generic
  steps — implement those details, not just the skeleton.
- A playbook is done when the scenario works end-to-end and passes the
  verification + final review steps.

## Inventory

30 scenarios: activity-feed, admin-panel, authentication, authorization, blog,
charts, crud, dashboard, design-system, ecommerce, error-monitoring,
feature-flags, file-upload, forms, infinite-scroll, kanban, landing-page,
localization, modal-system, multi-step-form, notifications-center, notifications,
offline-mode, pagination, pwa, role-management, search, settings,
table-heavy-ui, theme.

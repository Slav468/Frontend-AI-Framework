// Scenario data (part 2) for playbooks. Merged with part 1 by scenarioify.js.

const SCENARIOS = {
  "activity-feed": {
    purpose: "Chronological activity stream for a user or entity.",
    specifics: [
      "Item model: actor, verb, target, timestamp, grouping keys (dedupe bursts).",
      "Feed types: global, user-scoped, entity-scoped; pagination + real-time increments.",
      "Read/unread state and notification coupling if any.",
      "Empty/loading/error states; retry with back-off for real-time connection loss.",
    ],
    pitfalls: [
      "Duplicating items between polling and websocket pushes.",
    ],
  },
  "admin-panel": {
    purpose: "Internal management UI: list, edit, audit, permissions.",
    specifics: [
      "Focus on table-heavy listing, bulk actions, inline edit, filtering, exports.",
      "Role-based visibility of admin controls; every action server-authorized.",
      "Audit log of admin actions; confirmation for destructive operations.",
      "Performance for large datasets: virtualized tables, deferred charts.",
    ],
    pitfalls: [
      "Admin-only routes guarded only client-side; expensive list queries without pagination.",
    ],
  },
  blog: {
    purpose: "Content publishing: articles, list, detail, RSS, SEO.",
    specifics: [
      "Content model: post (title, slug, body, excerpt, cover, tags, author, dates), drafts/published.",
      "SEO-first: metadata, JSON-LD Article, canonical, sitemap, open graph.",
      "List + detail routes; reading UX (typography, previous/next, related posts).",
      "Authoring path (CMS/admin) separate from the public read path; cache invalidation on publish.",
    ],
    pitfalls: [
      "Client-side rendering of articles (bad for SEO); slug collisions; missing sitemap updates.",
    ],
  },
  charts: {
    purpose: "Data visualization embedded in the UI.",
    specifics: [
      "Chart library choice (or SVG/CSS for simple cases) consistent with the project.",
      "Data model: typed series; empty/partial data handled without broken axes.",
      "Responsive resize; accessibility (aria-label summary, table alternative).",
      "Performance: aggregate server-side; avoid re-render on unrelated state.",
    ],
    pitfalls: [
      "Animating on every data change; charts built from full unaggregated datasets.",
    ],
  },
  "design-system": {
    purpose: "Cohesive component library shared across the product.",
    specifics: [
      "Tokens first (color/type/space/radius) — components consume tokens, not literals.",
      "Component inventory per pattern (button/input/modal/table/…) with states and variants.",
      "Documentation: props table, usage examples, a11y notes per component.",
      "Versioning of shared package; breaking-change policy and migration path.",
    ],
    pitfalls: [
      "Forking components per feature instead of extending the system; token drift.",
    ],
  },
  ecommerce: {
    purpose: "Catalog, product detail, cart and checkout.",
    specifics: [
      "Domain: product, variant, price, inventory, cart, order — types shared with backend.",
      "Cart state (optimistic add, quantity, removal) and price reconciliation server-side.",
      "Checkout flow: address → payment → confirmation; idempotency for payment retries.",
      "Performance: LCP for product pages (images), listing virtualization.",
    ],
    pitfalls: [
      "Trusting client-side price/total; double submissions on payment.",
    ],
  },
  "error-monitoring": {
    purpose: "Error capture, grouping and surfacing for the product team.",
    specifics: [
      "Boundary: window error/`unhandledrejection` + framework error boundaries + API failures.",
      "Payload: stack, context (route, user id if allowed), version, timestamps; PII filtering.",
      "Grouping by fingerprint; severity mapping; alert routing.",
      "User-visible fallback while errors are captured; avoid infinite loops (don't report from reporters).",
    ],
    pitfalls: [
      "Sending full user state/session tokens to the collector; feedback loop on report failures.",
    ],
  },
  "feature-flags": {
    purpose: "Ship features behind toggles with safe rollout.",
    specifics: [
      "Flag model: key, env, targeting (user/rollout %), default off/on policy.",
      "Client access pattern: typed flag client; server-side evaluation for auth/perf-sensitive flags.",
      "Cleanup: remove dead branches after the flag ships; flag-name registry.",
      "Atomic config vs live updates (refresh without reload if supported).",
    ],
    pitfalls: [
      "Flag sprawl (no cleanup); evaluation done in render with non-memoized context.",
    ],
  },
  "file-upload": {
    purpose: "Client upload with progress, validation and error recovery.",
    specifics: [
      "Flow: pick/drop → validate (size/type) → upload (XHR/`fetch` with progress, or presigned direct) → done.",
      "States: idle, uploading (percent), paused/resumed if supported, done, error (retry), cancelled.",
      "Concurrency/queue for multiple files; limits enforced server-side too.",
      "Accessibility: keyboard for drag-drop alternative; status announcements.",
    ],
    pitfalls: [
      "Uploading to the same server without size limits; progress bars from estimates instead of events.",
    ],
  },
  kanban: {
    purpose: "Column/board view with drag-drop for workflow items.",
    specifics: [
      "Board model: columns (statuses), cards, ordering; server persistence (order index) on drop.",
      "Drag-drop a11y: keyboard alternative (move menu), focus management.",
      "Optimistic moves with rollback on failure; debounced persistence.",
      "Card details panel; column limits/warnings.",
    ],
    pitfalls: [
      "Ordering lost on refresh (no server column); drag unverifiable by keyboard.",
    ],
  },
"landing-page": {
    purpose: "Conversions-driven marketing single page.",
    specifics: [
      "Sections: hero, proof/social, features, pricing/CTA, footer; one primary CTA per viewport.",
      "SEO/OG critical; LCP = hero image/text; fast above-the-fold render.",
      "Minimal client JS; interactivity small and purposeful (form, FAQ accordion).",
      "Copy is design (write genuinely, avoid generic patterns, see `ui/frontend-design`).",
    ],
    pitfalls: [
      "Heavy fonts/hero images hurting LCP; many CTAs diluting conversion.",
    ],
  },
  localization: {
    purpose: "i18n/l10n across routes, dates, numbers and plurals.",
    specifics: [
      "Key management: single source (catalog files), fallback locale, no hardcoded strings.",
      "Locale-aware formatting: `Intl` for dates/numbers; plural rules per locale.",
      "Routing: locale prefix, redirects, `hreflang`, translated meta.",
      "RTL support if needed; right-to-left layout, not just text.",
    ],
    pitfalls: [
      "Concatenating translated strings; forgetting ICU plurals; missing `lang`/`dir`.",
    ],
  },
  "modal-system": {
    purpose: "Consistent, accessible modals/drawers across the app.",
    specifics: [
      "Root API (context + portal): open/close by id, stacked modals, no DIY per-feature engines.",
      "Focus trap, initial focus, return focus, `Escape` close, scroll lock, backdrop click policy.",
      "Semantics: `role='dialog'` + `aria-modal`, labelled by title.",
      "Lifecycle: lazy content, clean unmount, callbacks on open/close.",
    ],
    pitfalls: [
      "Multiple uncoordinated modal implementations; focus escaping the dialog.",
    ],
  },
  "notifications-center": {
    purpose: "In-app notification list with unread state and actions.",
    specifics: [
      "Item model: type, actor, target, read flag, timestamps, actions (mark read, open, dismiss).",
      "Unread badge count; refresh policy (poll vs websocket); dedupe.",
      "Per-type rendering; empty and error states; pagination/infinite list.",
      "Action routing (click → navigate); a11y announcements for new notifications.",
    ],
    pitfalls: [
      "Polling the whole list for a badge; unread state not server-persisted.",
    ],
  },
  notifications: {
    purpose: "System/browser notifications for user events.",
    specifics: [
      "Permission flow (engaging, contextual request); fallback to in-app.",
      "Payload: title/body/icon; click → deep link; action buttons if supported.",
      "Token registration and deactivation; per-type opt-in/opt-out.",
      "Service worker (web push) lifecycle and update handling.",
    ],
    pitfalls: [
      "Requesting permission on first visit; leaks of sensitive content in body.",
    ],
  },
"offline-mode": {
    purpose: "Graceful behavior without network for a web app.",
    specifics: [
      "Strategy per resource: cache-first (assets, read views) vs network-first (fresh data) vs none.",
      "Service worker: precache shell, runtime caching rules, update flow.",
      "Queueing mutations offline with clear sync status; conflict policy on reconnect.",
      "Detect online/offline and surface state; stale-while-revalidate for read views.",
    ],
    pitfalls: [
      "SW caching a poisoned response; optimistic writes silently lost on reconnect.",
    ],
  },
  pwa: {
    purpose: "Installable, reliable, fast web app (the full PWA checklist).",
    specifics: [
      "Manifest: name, icons, start_url, display, theme/background colors.",
      "Service worker + caching strategy per `offline-mode`; update lifecycle.",
      "HTTPS, viewport, safe-area handling; app-shell loading.",
      "Lighthouse PWA-oriented audits; iOS-specific icon/splash quirks.",
    ],
    pitfalls: [
      "Reusing the offline strategy unchecked for authenticated/private routes.",
    ],
  },
  "role-management": {
    purpose: "Admin UI for managing users, roles and permissions.",
    specifics: [
      "Model: users ↔ roles ↔ permissions; assignable scopes (org/project).",
      "UI: user list, role editor with permission matrix; conflict detection (inheritance).",
      "All mutations server-authorized; audit trail; prevent lockout (can't remove own admin).",
      "Preview effect of changes before save where helpful.",
    ],
    pitfalls: [
      "Client-side permission checks as the only guard; cascading role deletion without review.",
    ],
  },
  settings: {
    purpose: "User/workspace settings forms and preferences.",
    specifics: [
      "Sections (profile, security, notifications, appearance) with their own save state.",
      "Dirty-state tracking (unsaved changes prompt), per-section save vs single save-all.",
      "Types: toggle/select/input/text; instant-save toggles vs debounced.",
      "Validation per field; optimistic UI with server confirmation.",
    ],
    pitfalls: [
      "Global save button that loses half-edited sections; toggles that save nothing on error.",
    ],
  },
  "table-heavy-ui": {
    purpose: "Dense data tables: sort, filter, pagination, selection, edit.",
    specifics: [
      "Column model: definition, sortable/filterable, formatter; typed row data.",
      "Selection: single/multi, cross-page, select-all semantics and limits.",
      "Inline edit with cell-level validation vs row-form; bulk actions.",
      "A11y: table semantics, sort indicators, keyboard nav for row actions.",
    ],
    pitfalls: [
      "All rows rendered without virtualization; column sort state not in URL.",
    ],
  },
  theme: {
    purpose: "Theming (light/dark/custom) implemented through tokens.",
    specifics: [
      "Token sets (light/dark) mapped to the same component consumers; no component-level color switching.",
      "Theme source: system preference, manual toggle, persisted choice — with fallback order.",
      "Contrast compliance in both themes; `color-scheme` set; images needing theme variants.",
      "No flash on load (inline early theme script) and no layout shift switching themes.",
    ],
    pitfalls: [
      "Hardcoded colors in components; theme-class detection before hydration (FOUC).",
    ],
  },
};

module.exports = { SCENARIOS };
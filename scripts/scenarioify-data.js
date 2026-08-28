// Scenario data (part 1) for playbooks — domain-specific essence each playbook
// must carry: purpose, key flows/data, states/edge cases, common pitfalls.

const SCENARIOS = {
  authentication: {
    purpose: "Login, signup, session handling and logout with server-side truth.",
    specifics: [
      "Flows: sign in, sign up, forgot/reset password, log out, session refresh, email verification.",
      "Session model: httpOnly cookie token (preferred) vs memory + refresh; define expiry and rotation.",
      "Session state in the client: current user, loading, authenticated/anonymous/unverified.",
      "Protected routes: server-side guard (middleware) is the gate; client redirect is UX only.",
      "Error states per flow: invalid credentials, locked account, expired/revoked session, network.",
    ],
    pitfalls: [
      "Auth decisions made twice with contradictory logic (client vs server).",
      "Token in localStorage readable by XSS; ad-hoc refresh instead of a library.",
    ],
  },
  authorization: {
    purpose: "Role/scope-based access control applied at every boundary.",
    specifics: [
      "Model roles/permissions explicitly (RBAC roles vs permission claims); grants live in one module.",
      "Enforce server-side on every API/route; UI hides/shadows actions but never grants.",
      "Hierarchies: admin overrides, org-scoping of owned resources.",
      "Unauthorized UX: redirect to login vs forbidden page vs graceful disable.",
    ],
    pitfalls: [
      "Only hiding UI without server checks; permission drift after roles change.",
    ],
  },
  crud: {
    purpose: "Typed CRUD feature for one resource with all async states.",
    specifics: [
      "API surface: list (params/pagination/sort/filter), get, create, update, delete.",
      "Domain types + request/response schemas; optimistic vs refetch-on-mutate decision.",
      "States: loading (initial + loading-more), empty, error (per action), success/invalidated.",
      "Invalidate or update the list cache scoped to the resource after mutations.",
      "Delete confirmations, irreversible-action warnings, optimistic rollback.",
    ],
    pitfalls: [
      "List cache not invalidated after mutations; stale data shown.",
      "Forms that lose data when a validation error re-renders.",
    ],
  },
  dashboard: {
    purpose: "Aggregated data view: widgets, metrics and navigation to detail.",
    specifics: [
      "Data per widget: endpoint/query, refresh cadence (live vs on demand), summary vs drill-down.",
      "Layout: responsive grid that degrades gracefully to a single column.",
      "Loading skeleton per widget (parallel fetch, independent failures).",
      "Empty/error states per widget must not break the rest of the page.",
      "Time ranges and filters shared across widgets (one source of state).",
    ],
    pitfalls: [
      "One failing widget blocking the whole dashboard; refetch storms from many widgets.",
    ],
  },
forms: {
    purpose: "Validated forms with submission states and accessible errors.",
    specifics: [
      "Field model: typed values, per-field validation, cross-field rules (e.g. password match).",
      "Submission machine: idle → submitting → success | error (field + form errors).",
      "Accessible errors: `aria-invalid` + `role='alert'`, focus first invalid field.",
      "Use the project's form stack (react-hook-form + zod or equivalent); don't hand-roll state.",
      "Mode: client validation for UX, server validation as the real gate.",
    ],
    pitfalls: [
      "Clearing fields on an unrelated re-render; error text lost on resubmit.",
    ],
  },
  "multi-step-form": {
    purpose: "Long forms split into steps with guarded navigation and a summary.",
    specifics: [
      "Step model: ordered steps, current index, per-step validity, visited set.",
      "Navigation guards: cannot advance past an invalid step; back preserves values.",
      "State: single source (form store) vs per-step; persistence across refresh if required.",
      "Final review step before submit; submit progress visible from any step.",
      "Accessibility: step indicator semantics; focus moved on step change.",
    ],
    pitfalls: [
      "Data loss on back/refresh; fields validated at the wrong time.",
    ],
  },
  pagination: {
    purpose: "Server/client pagination with correct semantics and cache keys.",
    specifics: [
      "Model: page/cursor/offset; know total-count availability and ordering stability.",
      "UI: numbered pages, prev/next, page size, jump-to; links if SEO matters.",
      "State: current page, sort, filters — mirrored in URL where shareable.",
      "Loading: skeleton on page change; guard against fast-switch races.",
      "Cache key: (page, filter, sort); invalidate on mutation.",
    ],
    pitfalls: [
      "Array index as key after page change; stale page data shown when filters change.",
    ],
  },
  "infinite-scroll": {
    purpose: "Continuous scroll loading for long feeds and lists.",
    specifics: [
      "Trigger: `IntersectionObserver` sentinel; one in-flight page guard.",
      "State: items[], nextCursor, loadingMore, hasMore, initial loading, empty, error+retry.",
      "Append with stable keys; dedupe on overlap; scroll restoration on back.",
      "Accessibility: announce newly loaded items; back off on repeated errors.",
    ],
    pitfalls: [
      "Repeated triggers from multiple observers; duplicate items when data changes mid-stream.",
    ],
  },
  search: {
    purpose: "Search UI with debounce, race handling and explicit result states.",
    specifics: [
      "Input: debounce (~300 ms), min chars, clear action; query in URL where shareable.",
      "Race handling: only the latest request renders (abort or sequence token).",
      "Result states: idle, searching, no-results, error, results — all announced.",
      "Result list: keyboard navigation, `aria-selected`, Enter opens; highlight matches if useful.",
      "Advanced: facets/filters server-side; recent searches.",
    ],
    pitfalls: [
      "Out-of-order responses rendering stale results; a request per keystroke.",
    ],
  },
};

module.exports = { SCENARIOS };
#!/usr/bin/env node
// feedback-providers.js — consolidated feedback provider factory.
//
// Replaces the per-layer boilerplate of feedback-store.js and
// feedback-lifecycle.js with a single namespaced module:
//   - providers.store   — everything from feedback-store.js (persistence)
//   - providers.lifecycle — everything from feedback-lifecycle.js (business logic)
//
// Stable API: each old file re-exports from this module, so existing
// `require('./feedback-store')` and `require('./feedback-lifecycle')` calls
// keep working unchanged.

'use strict';

const store = require('./feedback-store');
const lifecycle = require('./feedback-lifecycle');

module.exports = {
  store,
  lifecycle,
};

// Backwards-compatible named exports: each old file re-exports its slice.
module.exports.store = store;
module.exports.lifecycle = lifecycle;

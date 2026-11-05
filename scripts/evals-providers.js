#!/usr/bin/env node
// evals-providers.js — consolidated evals provider factory.
//
// Re-exports everything from evals-staleness.js and prune-evals-results.js
// under a single module, so consumers can import one module instead of two.
//
//   const { analyze, prune, ... } = require('./evals-providers');
//
// Stable API: each source file keeps its own module.exports, so existing
// `require('./evals-staleness')` and `require('./prune-evals-results')` calls
// keep working unchanged.

'use strict';

const staleness = require('./evals-staleness');
const prune = require('./prune-evals-results');

module.exports = {
  ...staleness,
  ...prune,
  staleness,
  prune,
};

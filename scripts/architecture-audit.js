#!/usr/bin/env node
const fs = require('fs'),
  path = require('path');
const ROOT = path.resolve(__dirname, '..');
const required = [
  'scripts/runtime.js',
  'scripts/context-engine.js',
  'scripts/agent-selection.js',
  'scripts/verification.js',
  'scripts/evidence-export.js',
  'scripts/reproducibility-compare.js',
  'scripts/diagnostics.js',
  'config/runtime-v2.json',
  'config/resource-limits-v1.json',
];
const problems = [];
for (const f of required) if (!fs.existsSync(path.join(ROOT, f))) problems.push(`MISSING:${f}`);
// runtime.js is required above, so its absence is already a recorded problem.
// Reading it unguarded made this gate crash with a stack trace and an empty
// stdout on exactly the case it exists to report: a missing core file. The
// structural checks below only apply to a runtime.js that is actually present.
const runtimePath = path.join(ROOT, 'scripts/runtime.js');
if (fs.existsSync(runtimePath)) {
  const runtime = fs.readFileSync(runtimePath, 'utf8');
  if ((runtime.match(/agentSelection/g) || []).length < 2)
    problems.push('ROUTING_INTEGRATION_MISSING');
  if (!runtime.includes("require('./event-schema')")) problems.push('EVENT_SCHEMA_NOT_BOUND');
  if (!runtime.includes("require('./runtime-integrity')")) problems.push('INTEGRITY_NOT_BOUND');
  if (!runtime.includes("require('./resource-limits')")) problems.push('RESOURCE_POLICY_NOT_BOUND');
}
const docsDir = path.join(ROOT, 'docs');
const docs = fs.existsSync(docsDir) ? fs.readdirSync(docsDir).filter((x) => x.endsWith('.md')) : [];
for (const marker of [
  'ARCHITECTURE-REFERENCE-P9.md',
  'EXTENSION-API-P9.md',
  'E2E-EXAMPLE-P9.md',
  'TROUBLESHOOTING-P9.md',
  'RELEASE-GUIDE-P9.md',
])
  if (!docs.includes(marker)) problems.push(`DOC_MISSING:${marker}`);
const result = { schemaVersion: 1, status: problems.length ? 'FAIL' : 'PASS', problems };
module.exports = { audit: () => result };
if (require.main === module) {
  console.log(JSON.stringify(result, null, 2));
  process.exit(problems.length ? 1 : 0);
}

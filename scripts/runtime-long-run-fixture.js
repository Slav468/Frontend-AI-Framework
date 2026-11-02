#!/usr/bin/env node
const durationMs = Number(
    (process.argv.find((a) => a.startsWith('--duration-ms=')) || '').split('=')[1] || 2500,
);
setTimeout(() => process.exit(0), durationMs);

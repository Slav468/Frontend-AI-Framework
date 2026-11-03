// Runs a locally installed npm CLI (eslint, stylelint, prettier, markdownlint) through the
// current Node binary instead of a node_modules/.bin shim.
//
// Why: the shims are shell scripts on Windows (.cmd) and symlinks elsewhere. Spawning the
// package's own JS entry file with process.execPath behaves the same on Windows, macOS and
// Linux, needs no shell, and survives paths with spaces.
//
// The tool's output goes straight to the terminal (stdio: inherit) and its exit code is
// passed through, so a failing linter is visible and fails the gate.

const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');

function resolveBin(pkgName, binName) {
  const pkgDir = path.join(ROOT, 'node_modules', pkgName);
  const manifest = path.join(pkgDir, 'package.json');
  if (!fs.existsSync(manifest)) return null;
  const { bin } = JSON.parse(fs.readFileSync(manifest, 'utf8'));
  const rel = typeof bin === 'string' ? bin : bin && bin[binName];
  return rel ? path.join(pkgDir, rel) : null;
}

function runTool(pkgName, binName, args) {
  const entry = resolveBin(pkgName, binName);
  if (!entry) {
    console.error(`${binName}: node_modules/${pkgName} is not installed — run \`npm ci\` first.`);
    return 1;
  }
  const r = spawnSync(process.execPath, [entry, ...args], { cwd: ROOT, stdio: 'inherit' });
  if (r.error) {
    console.error(`${binName}: ${r.error.message}`);
    return 1;
  }
  return r.status === null ? 1 : r.status;
}

module.exports = { ROOT, resolveBin, runTool };

#!/usr/bin/env node
// package-manager.js — shell-free resolution of package-manager commands.
//
// Windows cannot start the npm shim without a shell:
//   * `npm`     → ENOENT (spawn does not apply PATHEXT)
//   * `npm.cmd` → EINVAL (Node requires `shell: true` for .cmd since the
//     CVE-2024-27980 fix — and FAIF's execution contract is shell-free).
// Node ships npm as a plain JS entry, so gates run `node <npm-cli.js> …`
// instead: same CLI, no shell, identical behavior on Windows and POSIX.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

// Package managers whose CLI entry can be located next to the Node binary.
const CLI_ENTRY = {
    npm: ['node_modules', 'npm', 'bin', 'npm-cli.js'],
};

function resolve(pm, args = []) {
    const entry = CLI_ENTRY[pm];
    if (entry) {
        const cli = path.join(path.dirname(process.execPath), ...entry);
        if (fs.existsSync(cli)) return [process.execPath, cli, ...args];
    }
    return [pm, ...args];
}

function run(pm, args = [], options = {}) {
    const [file, ...rest] = resolve(pm, args);
    return spawnSync(file, rest, options);
}

module.exports = { resolve, run, CLI_ENTRY };

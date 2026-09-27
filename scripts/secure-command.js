'use strict';

const META = new Set([';','&','|','<','>','`','$','(',')','{','}','!']);

// A backslash only escapes when it precedes a quote, whitespace or another
// backslash. Everywhere else — notably in Windows paths such as
// `C:\Program Files\nodejs\node.exe` — it is a literal character. Treating every
// backslash as an escape silently rewrote the executable path (`C:Program
// Filesnodejsnode.exe`), so the spawn failed with ENOENT on Windows hosts while
// Linux CI stayed green. It also stripped `\n` inside quoted JS snippets.
function isEscapable(next) {
  return next === '"' || next === "'" || next === '\\' || (next !== undefined && /\s/.test(next));
}

function tokenize(command) {
  if (typeof command !== 'string' || !command.trim()) throw new Error('command is required');
  const out = [];
  let cur = '', quote = null;
  const chars = [...command.trim()];
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    if (ch === '\\' && quote !== "'" && isEscapable(chars[i + 1])) { cur += chars[i + 1]; i += 1; continue; }
    if (!quote && META.has(ch)) throw new Error(`UNSAFE_COMMAND_SYNTAX: shell metacharacter ${ch} is not allowed`);
    if (quote) { if (ch === quote) quote = null; else cur += ch; continue; }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (/\s/.test(ch)) { if (cur) { out.push(cur); cur = ''; } continue; }
    cur += ch;
  }
  if (quote) throw new Error('UNSAFE_COMMAND_SYNTAX: unterminated quote');
  if (cur) out.push(cur);
  if (!out.length) throw new Error('command is required');
  return out;
}

function spawnOptions(options = {}) {
  const { command, cwd, timeout, maxBuffer, env } = options;
  const [file, ...args] = tokenize(command);
  return { file, args, spawn: { cwd, encoding: 'utf8', timeout, maxBuffer, env } };
}

// Windows resolves no batch shim through CreateProcess: a `.cmd`/`.bat` program
// (which is what npm installs for every JS CLI on Windows) is a script for
// `cmd.exe`, and Node refuses to spawn one without a shell. Relying on
// `shell: true` would escape arguments by concatenation and defeat this
// module's metacharacter rules, so the hop through ComSpec is explicit and the
// program/arguments stay separate argv entries — no command string is built.
//
// The decision is made from the resolved file extension, never from the agent
// id, so every host agent benefits (Cline, Copilot, Codex, Claude, Gemini, any
// custom CLI). Known limit: ComSpec's parser cannot carry a literal double
// quote inside an argument; `tokenize` already rejects the metacharacters that
// would make a command string unsafe.
//
// `deps` is injectable for tests: { platform, comspec }.
function resolveSpawn(file, args = [], deps = {}) {
  const platform = deps.platform || process.platform;
  if (platform !== 'win32') return { file, args: [...args] };
  if (!/\.(cmd|bat)$/i.test(file)) return { file, args: [...args] };
  const comspec = deps.comspec || process.env.ComSpec || 'cmd.exe';
  return { file: comspec, args: ['/d', '/c', file, ...args] };
}

module.exports = { tokenize, spawnOptions, resolveSpawn };

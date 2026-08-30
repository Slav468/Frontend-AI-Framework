// agent-paths.js — cross-platform path resolution for all supported AI agents.
//
// Priority order (highest first):
//   1. CLI argument (--global)
//   2. ENV variable (CLINE_HOME, CLAUDE_HOME, etc.)
//   3. Platform-specific default
//   4. Hardcoded fallback
//
// Usage:
//
//   const { resolveAgentHome, AGENTS } = require("./agent-paths");
//   const home = resolveAgentHome("cline");           // respects ENV + CLI
//   const home = resolveAgentHome("cline", { global: true });  // force global
//   const home = resolveAgentHome("cline", { cwd: "/my/project" });  // per-project

const os = require("os");
const path = require("path");

// ─── Platform defaults ──────────────────────────────────────────────────────────

function defaultClineHome() {
  if (os.platform() === "win32") {
    return path.join(os.homedir(), ".cline");
  }
  return path.join(os.homedir(), ".cline");
}

function defaultClaudeHome() {
  if (os.platform() === "win32") {
    return path.join(os.homedir(), ".claude");
  }
  return path.join(os.homedir(), ".claude");
}

function defaultCursorHome() {
  if (os.platform() === "win32") {
    return path.join(process.env.APPDATA || os.homedir(), "Cursor");
  }
  return path.join(os.homedir(), ".cursor");
}

function defaultGeminiHome() {
  if (os.platform() === "win32") {
    return path.join(os.homedir(), ".gemini");
function parseArgs(argv) {
  const result = { global: false, cwd: null, positional: [] };
  const args = argv.slice(2); // skip node + script
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--global" || arg === "-g") {
      result.global = true;
    } else if (arg === "--cwd" && i + 1 < args.length) {
      result.cwd = args[++i];
    } else if (arg.startsWith("--cwd=")) {
      result.cwd = arg.slice(6);
    } else if (!arg.startsWith("-")) {
      result.positional.push(arg);
    }
  }
  return result;
}

  }
  return path.join(os.homedir(), ".gemini");
}

function defaultCodexHome() {
  // Codex CLI — no standard home, use ~/.agents/codex
  return path.join(os.homedir(), ".agents", "codex");
}

// ─── Registry ──────────────────────────────────────────────────────────────────

const AGENTS = {
  cline: {
    name: "Cline",
    env: "CLINE_HOME",
    default: defaultClineHome,
    adapterRoot: ".cline",
    // Cline-specific: skills exported to ~/.cline/skills (not .cline/skills)
    skillsSubdir: null, // null = directly under home
  },
  claude: {
    name: "Claude Code",
    env: "CLAUDE_HOME",
    default: defaultClaudeHome,
    adapterRoot: ".claude",
    skillsSubdir: null,
  },
  cursor: {
    name: "Cursor",
    env: "CURSOR_HOME",
    default: defaultCursorHome,
    adapterRoot: ".cursor",
    skillsSubdir: null,
  },
  gemini: {
    name: "Gemini CLI",
    env: "GEMINI_HOME",
    default: defaultGeminiHome,
    adapterRoot: ".gemini/framework",
    skillsSubdir: null,
  },
  codex: {
    name: "Codex CLI",
    env: "CODEX_HOME",
    default: defaultCodexHome,
    adapterRoot: ".agents/framework",
    skillsSubdir: null,
  },
};

// ─── CLI argument parser ───────────────────────────────────────────────────────
// Parses argv for global/cwd flags, returns { global, cwd, positional }.

function parseArgs(argv) {
  const result = { global: false, cwd: null, positional: [] };
  const args = argv.slice(2); // skip node + script
  for (const arg of args) {
    if (arg === "--global" || arg === "-g") {
      result.global = true;
    } else if (arg === "--cwd") {
      // next arg is path
    } else if (arg.startsWith("--cwd=")) {
      result.cwd = arg.slice(6);
    } else if (!arg.startsWith("-")) {
      result.positional.push(arg);
    }
  }
  return result;
}

// ─── Main resolver ─────────────────────────────────────────────────────────────

/**
 * Resolve the agent home directory.
 *
 * @param {string} agent  - agent key (e.g. "cline")
 * @param {object} opts   - { global, cwd }
 *   global: true  → force global (agent home), ignore cwd
 *   global: false  → force per-project (cwd/.cline)
 *   cwd: <path>   → use this as project dir for per-project installs
 * @returns {string} absolute path
 */
function resolveAgentHome(agent, opts = {}) {
  const cfg = AGENTS[agent];
  if (!cfg) {
    throw new Error(
      `unknown agent: ${agent}. Known: ${Object.keys(AGENTS).join(", ")}`
    );
  }

  const { global = false, cwd = process.cwd() } = opts;

  // 1. ENV variable
  const envPath = process.env[cfg.env];
  if (envPath) return path.resolve(envPath);

  // 2. Global flag → use agent home
  if (global) return cfg.default();

  // 3. Per-project → cwd / agent-root
  //    For "cline" this means <cwd>/.cline/ — where the agent reads from
  return path.resolve(cwd, cfg.adapterRoot);
}

/**
 * Resolve the skills output directory for an agent.
 * For Cline: ~/.cline/skills (not ~/.cline/.cline/skills)
 * For others: <home>/skills or <home>/<adapter-root>/skills
 */
function resolveSkillsDir(agent, opts = {}) {
  const home = resolveAgentHome(agent, opts);
  const cfg = AGENTS[agent];

  if (agent === "cline" || agent === "claude" || agent === "cursor") {
    // These agents read skills directly from home/skills
    return path.join(home, "skills");
  }

  // Others: skills inside the adapter root
  return path.join(home, "skills");
}

/**
 * List all supported agent names.
 */
function listAgents() {
  return Object.entries(AGENTS).map(([key, cfg]) => ({
    key,
    name: cfg.name,
    env: cfg.env,
    default: cfg.default(),
    skillsDir: key === "cline" || key === "claude" || key === "cursor"
      ? path.join(cfg.default(), "skills")
      : path.join(cfg.default(), "skills"),
  }));
}

module.exports = {
  AGENTS,
  resolveAgentHome,
  resolveSkillsDir,
  listAgents,
  parseArgs,
};

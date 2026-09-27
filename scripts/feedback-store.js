// scripts/feedback-store.js — canonical Host → Framework feedback store.
//
// Host projects keep feedback local and agent-agnostic:
//
//   <project>/.faif/feedback/
//   ├── gaps/        GAP-YYYYMMDD-NNN.json
//   ├── lessons/     LES-YYYYMMDD-NNN.json
//   └── incidents/   INC-YYYYMMDD-NNN.json
//
// Every record carries the fixed field set (id, createdAt, source, project,
// type, severity, component, problem, evidence, impact, proposedResolution,
// status) so any agent or human can read it without FAIF-specific tooling.
// Export copies records into the framework inbox (docs/feedback/inbox/)
// idempotently by id; nothing else in the framework is ever modified —
// human review owns the next pipeline step (no automatic framework changes).
//
// Store root resolution (resolveStoreRoot), highest priority first:
//   1. FAIF_FEEDBACK_DIR          — explicit override (tests, CI, odd layouts)
//   2. nearest .faif/ walking up from cwd — installed host mode
//   3. null — no store here (the framework repo itself logs docs/gaps.md)
//
// Framework target resolution (resolveFrameworkTarget), highest priority first:
//   1. FAIF_HOME — framework checkout root (env)
//   2. <project>/.faif/config/feedback.json → frameworkRoot, written by
//      install-agent.js so a fresh install knows where it came from
//   3. null → export reports DEFERRED and keeps records local (never fails)

const fs = require("fs");
const path = require("path");

const SCHEMA_VERSION = 1;
const TYPES = ["gap", "lesson", "incident"];
const TYPE_DIRS = { gap: "gaps", lesson: "lessons", incident: "incidents" };
const TYPE_PREFIX = { gap: "GAP", lesson: "LES", incident: "INC" };
const SEVERITIES = ["low", "medium", "high", "critical"];
const STATUSES = ["open", "resolved"];
const FIELDS = [
  "id",
  "createdAt",
  "source",
  "project",
  "type",
  "severity",
  "component",
  "problem",
  "evidence",
  "impact",
  "proposedResolution",
  "status",
];
const ID_RE = /^(GAP|LES|INC)-\d{8}-\d{3}$/;

// ── Helpers ───────────────────────────────────────────────────────────────

function pad(n, width) {
  return String(n).padStart(width, "0");
}

function today(date) {
  const d = date || new Date();
  return d.getFullYear() + pad(d.getMonth() + 1, 2) + pad(d.getDate(), 2);
}

function resolveStoreRoot(cwd) {
  if (process.env.FAIF_FEEDBACK_DIR) return path.resolve(process.env.FAIF_FEEDBACK_DIR);
  let dir = path.resolve(cwd || process.cwd());
  for (;;) {
    const faif = path.join(dir, ".faif");
    if (fs.existsSync(faif) && fs.statSync(faif).isDirectory()) {
      return path.join(faif, "feedback");
    }
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

// The store lives at <project>/.faif/feedback; an override dir (tests) is
// treated as its own project container.
function projectRootOf(storeRoot) {
  const marker = path.sep + ".faif" + path.sep + "feedback";
  if (storeRoot.endsWith(marker)) return storeRoot.slice(0, -marker.length);
  return path.dirname(storeRoot);
}

function validateEntry(entry) {
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
    return ["record is not an object"];
  }
  const errors = [];
  for (const field of FIELDS) {
    if (typeof entry[field] !== "string" || entry[field].trim() === "") {
      errors.push("missing field: " + field);
    }
  }
  if (entry.id && !ID_RE.test(entry.id)) errors.push("malformed id: " + entry.id);
  if (entry.type && !TYPES.includes(entry.type)) errors.push("unknown type: " + entry.type);
  if (entry.severity && !SEVERITIES.includes(entry.severity)) errors.push("unknown severity: " + entry.severity);
  if (entry.status && !STATUSES.includes(entry.status)) errors.push("unknown status: " + entry.status);
  return errors;
}

function typeDir(storeRoot, type) {
  return path.join(storeRoot, TYPE_DIRS[type]);
}

function ensureStore(storeRoot) {
  for (const type of TYPES) fs.mkdirSync(typeDir(storeRoot, type), { recursive: true });
  return storeRoot;
}

function nextId(storeRoot, type, date) {
  const prefix = TYPE_PREFIX[type] + "-" + date + "-";
  let max = 0;
  const dir = typeDir(storeRoot, type);
  if (fs.existsSync(dir)) {
    for (const name of fs.readdirSync(dir)) {
      const m = name.match(new RegExp("^" + prefix + "(\\d{3})\\.json$"));
      if (m) max = Math.max(max, Number(m[1]));
    }
  }
  return prefix + pad(max + 1, 3);
}

// ── CRUD ──────────────────────────────────────────────────────────────────

function createEntry(storeRoot, type, fields) {
  if (!TYPES.includes(type)) throw new Error("unknown feedback type: " + type);
  ensureStore(storeRoot);
  const date = today();
  const entry = {
    schemaVersion: SCHEMA_VERSION,
    id: nextId(storeRoot, type, date),
    createdAt: new Date().toISOString(),
    source: fields.source || "report-gap",
    project: fields.project || path.basename(projectRootOf(storeRoot)),
    type: type,
    severity: SEVERITIES.includes(fields.severity) ? fields.severity : "medium",
    component: fields.component || "general",
    problem: String(fields.problem || "").trim(),
    evidence: fields.evidence || "_not provided_",
    impact: fields.impact || "_not provided_",
    proposedResolution: fields.proposedResolution || "_not provided_",
    status: "open",
  };
  const errors = validateEntry(entry);
  if (errors.length > 0) throw new Error("invalid feedback entry: " + errors.join("; "));
  const file = path.join(typeDir(storeRoot, type), entry.id + ".json");
  fs.writeFileSync(file, JSON.stringify(entry, null, 2) + "\n", "utf8");
  return { entry: entry, file: file };
}

function listEntries(storeRoot) {
  const entries = [];
  const corrupt = [];
  if (!storeRoot || !fs.existsSync(storeRoot)) return { entries: entries, corrupt: corrupt };
  for (const type of TYPES) {
    const dir = typeDir(storeRoot, type);
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir).sort()) {
      if (!name.endsWith(".json")) continue;
      const file = path.join(dir, name);
      let parsed;
      try {
        parsed = JSON.parse(fs.readFileSync(file, "utf8"));
      } catch (err) {
        corrupt.push({ file: file, error: "invalid JSON: " + err.message });
        continue;
      }
      const errors = validateEntry(parsed);
      if (errors.length > 0) {
        corrupt.push({ file: file, error: errors.join("; ") });
        continue;
      }
      entries.push(parsed);
    }
  }
  entries.sort(function (a, b) {
    if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1;
    return a.id < b.id ? -1 : 1;
  });
  return { entries: entries, corrupt: corrupt };
}

function findEntry(storeRoot, id) {
  if (!storeRoot || !fs.existsSync(storeRoot)) return null;
  for (const type of TYPES) {
    const file = path.join(typeDir(storeRoot, type), id + ".json");
    if (fs.existsSync(file)) {
      try {
        return { entry: JSON.parse(fs.readFileSync(file, "utf8")), file: file };
      } catch (err) {
        return { entry: null, file: file };
      }
    }
  }
  return null;
}

function resolveEntry(storeRoot, id) {
  const hit = findEntry(storeRoot, id);
  if (!hit || !hit.entry) return false;
  hit.entry.status = "resolved";
  fs.writeFileSync(hit.file, JSON.stringify(hit.entry, null, 2) + "\n", "utf8");
  return true;
}

// ── Framework target + export ─────────────────────────────────────────────

function inboxOf(frameworkRoot) {
  return path.join(frameworkRoot, "docs", "feedback", "inbox");
}

function resolveFrameworkTarget(cwd, storeRoot) {
  if (process.env.FAIF_HOME) {
    const root = path.resolve(process.env.FAIF_HOME);
    if (fs.existsSync(root) && fs.statSync(root).isDirectory()) {
      return { frameworkRoot: root, inboxDir: inboxOf(root) };
    }
    return null;
  }
  if (storeRoot) {
    const configPath = path.join(projectRootOf(storeRoot), ".faif", "config", "feedback.json");
    if (fs.existsSync(configPath)) {
      try {
        const cfg = JSON.parse(fs.readFileSync(configPath, "utf8"));
        if (cfg.frameworkRoot && fs.existsSync(cfg.frameworkRoot)) {
          return { frameworkRoot: cfg.frameworkRoot, inboxDir: inboxOf(cfg.frameworkRoot) };
        }
      } catch (err) {
        // unreadable config → treat as not configured, never crash
      }
    }
  }
  return null;
}

// Copies records into the inbox, idempotently by id. An inbox file with the
// same id and identical content is skipped; different content is reported as
// a conflict and never overwritten (human review resolves it).
function exportEntries(storeRoot, inboxDir) {
  const listed = listEntries(storeRoot);
  const result = { exported: [], skipped: [], conflicts: [], corrupt: listed.corrupt };
  fs.mkdirSync(inboxDir, { recursive: true });
  for (const entry of listed.entries) {
    const target = path.join(inboxDir, entry.id + ".json");
    if (fs.existsSync(target)) {
      let existing = null;
      try {
        existing = JSON.parse(fs.readFileSync(target, "utf8"));
      } catch (err) {
        existing = null;
      }
      if (existing && JSON.stringify(existing) === JSON.stringify(entry)) {
        result.skipped.push(entry.id);
      } else {
        result.conflicts.push(entry.id);
      }
      continue;
    }
    fs.writeFileSync(target, JSON.stringify(entry, null, 2) + "\n", "utf8");
    result.exported.push(entry.id);
  }
  return result;
}

module.exports = {
  SCHEMA_VERSION,
  TYPES,
  TYPE_DIRS,
  TYPE_PREFIX,
  SEVERITIES,
  STATUSES,
  FIELDS,
  ID_RE,
  pad,
  today,
  resolveStoreRoot,
  projectRootOf,
  validateEntry,
  ensureStore,
  nextId,
  createEntry,
  listEntries,
  findEntry,
  resolveEntry,
  inboxOf,
  resolveFrameworkTarget,
  exportEntries,
};

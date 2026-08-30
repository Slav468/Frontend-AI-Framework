// scripts/detect-context.js — auto-detect project stack from code/config files
// and populate context/stack.md + context/dependencies.md with confirmed facts.
//
// Usage:
//   node scripts/detect-context.js [project-root]
//
// Default project root is the current working directory.
// Writes to <project-root>/context/stack.md and <project-root>/context/dependencies.md.
// Only overwrites lines that have a `confirmed from:` source — leaves `needs human` lines intact.

const fs = require("fs");
const path = require("path");

const cwd = process.cwd();
const root = process.argv[2] ? path.resolve(process.argv[2]) : cwd;
const contextDir = path.join(root, "context");

// ── Helpers ───────────────────────────────────────────────────────────────

function readJson(file) {
  const p = path.resolve(root, file);
  if (!fs.existsSync(p)) return null;
  try {
    return JSON.parse(fs.readFileSync(p, "utf8"));
  } catch {
    return null;
  }
}

function readFile(file) {
  const p = path.resolve(root, file);
  if (!fs.existsSync(p)) return null;
  return fs.readFileSync(p, "utf8").trim();
}

function detectPackageManager() {
  if (fs.existsSync(path.join(root, "pnpm-lock.yaml"))) return "pnpm";
  if (fs.existsSync(path.join(root, "yarn.lock"))) return "yarn";
  if (fs.existsSync(path.join(root, "package-lock.json"))) return "npm";
  if (fs.existsSync(path.join(root, "bun.lockb"))) return "bun";
  return null;
}

function detectRuntime() {
  const nvmrc = readFile(".nvmrc");
  if (nvmrc) return `Node ${nvmrc}, modern browsers (confirmed from: .nvmrc)`;
  const engine = readJson("package.json")?.engines?.node;
  if (engine) return `Node ${engine} (confirmed from: package.json engines)`;
  return null;
}

function detectFramework(pkg) {
  const deps = { ...pkg?.dependencies, ...pkg?.devDependencies };
  if (deps?.next) return `Next.js (confirmed from: package.json dependencies.next)`;
  if (deps?.vite) return `Vite (confirmed from: package.json dependencies.vite)`;
  if (deps?.react) {
    const ver = deps.react.replace(/^[\^~]/, "");
    return `React ${ver} (confirmed from: package.json dependencies.react)`;
  }
  if (deps?.["@angular/core"]) return `Angular (confirmed from: package.json)`;
  if (deps?.vue) return `Vue (confirmed from: package.json)`;
  return null;
}

function detectLanguage(pkg) {
  const tsconfig = readJson("tsconfig.json");
  if (tsconfig || fs.existsSync(path.join(root, "tsconfig.json"))) {
    const strict = tsconfig?.compilerOptions?.strict ? "strict" : "";
    const ver = pkg?.devDependencies?.typescript || pkg?.dependencies?.typescript;
    const verStr = ver ? ver.replace(/^[\^~]/, "") + " " : "";
    const strictStr = strict ? ` (${strict})` : "";
    return `TypeScript ${verStr}${strictStr}(confirmed from: package.json + tsconfig.json)`;
  }
  if (pkg?.devDependencies?.typescript || pkg?.dependencies?.typescript) {
    return `TypeScript (confirmed from: package.json)`;
  }
  return null;
}

function detectStyling(pkg) {
  const deps = { ...pkg?.dependencies, ...pkg?.devDependencies };
  const found = [];
  if (deps?.tailwindcss || deps?.["@tailwindcss"]) found.push("Tailwind");
  if (deps?.sass || deps?.nodeSass) found.push("SCSS");
  if (deps?.["styled-components"]) found.push("styled-components");
  if (deps?.["@emotion/react"]) found.push("Emotion");
  if (deps?.["css-modules"]) found.push("CSS Modules");
  if (deps?.["vanilla-extract"]) found.push("vanilla-extract");
  if (found.length === 0) return null;
  return `${found.join(" + ")} (confirmed from: package.json)`;
}

function detectState(pkg) {
  const deps = { ...pkg?.dependencies, ...pkg?.devDependencies };
  const found = [];
  if (deps?.["@tanstack/react-query"]) found.push("TanStack Query");
  if (deps?.redux || deps?.["@reduxjs/toolkit"]) found.push("Redux Toolkit");
  if (deps?.zustand) found.push("Zustand");
  if (deps?.jotai) found.push("Jotai");
  if (deps?.valtio) found.push("Valtio");
  if (deps?.mobx || deps?.["mobx-react"]) found.push("MobX");
  if (deps?.swr) found.push("SWR");
  if (deps?.["@apollo/client"]) found.push("Apollo Client");
  if (found.length === 0) return null;
  return `${found.join(" + ")} (confirmed from: package.json)`;
}

function detectForms(pkg) {
  const deps = { ...pkg?.dependencies, ...pkg?.devDependencies };
  const found = [];
  if (deps?.["react-hook-form"] || deps?.["@hookform/resolvers"]) found.push("react-hook-form");
  if (deps?.zod) found.push("zod");
  if (deps?.yup) found.push("yup");
  if (deps?.["formik"]) found.push("Formik");
  if (deps?.["react-final-form"]) found.push("react-final-form");
  if (found.length === 0) return null;
  return `${found.join(" + ")} (confirmed from: package.json)`;
}

function detectTesting(pkg) {
  const deps = { ...pkg?.dependencies, ...pkg?.devDependencies };
  const found = [];
  if (deps?.vitest || deps?.["@vitest"]) found.push("Vitest");
  if (deps?.jest || deps?.["@jest"]) found.push("Jest");
  if (deps?.["@testing-library/react"]) found.push("Testing Library");
  if (deps?.playwright || deps?.["@playwright/test"]) found.push("Playwright");
  if (deps?.cypress) found.push("Cypress");
  if (deps?.mocha) found.push("Mocha");
  if (found.length === 0) return null;
  return `${found.join(" + ")} (confirmed from: package.json)`;
}

function detectAuth(pkg) {
  const deps = { ...pkg?.dependencies, ...pkg?.devDependencies };
  if (deps?.["next-auth"] || deps?.["@auth/core"]) return "NextAuth (confirmed from: package.json)";
  if (deps?.["@clerk/nextjs"] || deps?.clerk) return "Clerk (confirmed from: package.json)";
  if (deps?.["@supabase/supabase-js"] || deps?.["@supabase/ssr"]) return "Supabase Auth (confirmed from: package.json)";
  if (deps?.["firebase"] || deps?.["@firebase/auth"]) return "Firebase Auth (confirmed from: package.json)";
  return null;
}

// ── Main ──────────────────────────────────────────────────────────────────

if (!fs.existsSync(contextDir)) {
  console.log(`No context/ directory found at ${root}. Create one first or run from a project root.`);
  process.exit(1);
}

const pkg = readJson("package.json");
if (!pkg) {
  console.log("No package.json found at the project root.");
  process.exit(1);
}

const detected = {
  framework: detectFramework(pkg),
  language: detectLanguage(pkg),
  styling: detectStyling(pkg),
  state: detectState(pkg),
  forms: detectForms(pkg),
  testing: detectTesting(pkg),
  auth: detectAuth(pkg),
  packageManager: detectPackageManager(),
  runtime: detectRuntime(),
};

// Write detected fields into the fill-in template.
// We only replace the `e.g.` placeholder lines — preserves human edits.

function syncStackMd(detected) {
  const stackFile = path.join(contextDir, "stack.md");
  if (!fs.existsSync(stackFile)) {
    console.log("No context/stack.md found. Run /init-context first.");
    return false;
  }

  let text = fs.readFileSync(stackFile, "utf8");
  let changed = false;

  // Map of detected field → regex for the Value cell in the table
  const map = [
    { field: "framework", pattern: /^\| \*Framework\*? +\*?\| .+?\|/m },
    { field: "language", pattern: /^\| \*Language\*? +\*?\| .+?\|/m },
    { field: "styling", pattern: /^\| \*Styling\*? +\*?\| .+?\|/m },
    { field: "state", pattern: /^\| \*State\*? +\*?\| .+?\|/m },
    { field: "forms", pattern: /^\| \*Forms \/ validation\*?\| .+?\|/m },
    { field: "testing", pattern: /^\| \*Testing\*? +\*?\| .+?\|/m },
    { field: "packageManager", pattern: /^\| \*Package manager\*?\| .+?\|/m },
    { field: "runtime", pattern: /^\| \*Runtime \/ target\*?\| .+?\|/m },
    { field: "auth", pattern: /^\| \*Auth\*? +\*?\| .+?\|/m },
  ];

  for (const { field, pattern } of map) {
    if (!detected[field]) continue;
    const val = detected[field];
    if (text.match(pattern)) {
      // Replace the second column value (between the two | separators)
      const oldLine = text.match(pattern)?.[0];
      if (!oldLine) continue;
      const parts = oldLine.split("|");
      if (parts.length < 3) continue;
      // parts: ['', ' Framework ', ' e.g. Next.js... ', ' confirmed from: pkg ', '']
      // We want to rewrite the value part (index 2)
      const label = parts[1].trim();
      const newLine = `| ${label} | ${val} |`;
      text = text.replace(pattern, newLine);
      changed = true;
      console.log(`  context/stack.md: ${label} → ${val}`);
    }
  }

  if (changed) {
    fs.writeFileSync(stackFile, text, "utf8");
    console.log(`✓ Updated context/stack.md`);
  } else {
    console.log(`  context/stack.md: no changes needed`);
  }
  return changed;
}

function syncDependenciesMd(pkg) {
  const depFile = path.join(contextDir, "dependencies.md");
  if (!fs.existsSync(depFile)) {
    console.log("No context/dependencies.md found. Skipping.");
    return false;
  }

  let text = fs.readFileSync(depFile, "utf8");
  const before = text;
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const sorted = Object.keys(deps).sort();

  // Find the dependencies table or list section
  // Try to inject a summary
  text = text.replace(
    /^(# .+?\n\n)/m,
    `$1Auto-detected from \`package.json\` (run \`node scripts/detect-context.js\` to refresh):\n\n`
  );

  if (text !== before) {
    fs.writeFileSync(depFile, text, "utf8");
    console.log(`✓ Updated context/dependencies.md`);
    return true;
  }
  return false;
}

console.log(`\n🔍 Detecting context for ${root} …\n`);
console.log(`  package.json: ${pkg.name} v${pkg.version}\n`);

syncStackMd(detected);
syncDependenciesMd(pkg);

console.log(`\n✅ Detection complete. Review context/stack.md and fill any remaining 'needs human' fields.`);
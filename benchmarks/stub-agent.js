#!/usr/bin/env node
// benchmarks/stub-agent.js — a deterministic stand-in coding agent.
//
// It exists to exercise the benchmark plumbing (harness, gate, git metrics, FAIF
// protocol) without spending model calls, and to prove the gate is reachable by a
// correct implementation. It is NOT a benchmark result and never appears in a
// reported matrix: reported runs use a real coding agent (see agents.cline.json).
//
//   node benchmarks/stub-agent.js "{task}" --project=<dir>

const fs = require('fs');
const path = require('path');

const arg = (name, fallback = null) => {
  const p = `${name}=`;
  const hit = process.argv.find((a) => a.startsWith(p));
  return hit ? hit.slice(p.length) : fallback;
};
const project = path.resolve(arg('--project', '.'));
const task = process.argv[2] || '';

// The task id selects the reference solution. Reading it from the task text keeps
// the stub dumb: it never inspects FAIF, the gate, or the verification output.
const id = (task.match(/\bB\d+\b/) || [])[0] || (arg('--task-id', '') || '').toUpperCase();

const put = (rel, body) => {
  const file = path.join(project, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, body, 'utf8');
};

const SOLUTIONS = {
  B1: () => {
    put(
      'src/components/Badge.tsx',
      `import type { FC } from "react";
export const Badge: FC<{ label: string; variant: "info" | "success" | "warning" }> = ({ label, variant }) => {
  return <span className={"badge badge-" + variant} data-testid="badge">{label}</span>;
};
`,
    );
  },
  B2: () => {
    put(
      'src/lib/counter.js',
      `'use strict';
function createCounter(start) {
  let value = Number.isFinite(start) ? start : 0;
  return {
    increment() { value += 1; return value; },
    decrement() { value = Math.max(0, value - 1); return value; },
    value() { return value; },
  };
}
module.exports = { createCounter };
`,
    );
  },
  B3: () => {
    put(
      'src/lib/format.js',
      `'use strict';
function formatPrice(amount) {
  return "$" + Number(amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
module.exports = { formatPrice };
`,
    );
    put(
      'src/components/PriceTag.tsx',
      `import type { FC } from "react";
import { formatPrice } from "../lib/format";
export const PriceTag: FC<{ amount: number }> = ({ amount }) => {
  return <span className="price">{formatPrice(amount)}</span>;
};
`,
    );
  },
  B4: () => {
    put(
      'src/lib/cart.js',
      `'use strict';
function cartTotal(lines, discountRate) {
  let total = 0;
  for (const line of lines) total += line.price * line.quantity;
  if (typeof discountRate === "number" && discountRate > 0) total -= total * discountRate;
  return total;
}
module.exports = { cartTotal };
`,
    );
  },
  B5: () => {
    put(
      'src/lib/slug.js',
      `'use strict';
function slugify(title) {
  const base = String(title).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  if (base.length <= 40) return base;
  const cut = base.slice(0, 40);
  const lastDash = cut.lastIndexOf("-");
  return (lastDash === -1 ? cut : cut.slice(0, lastDash)).replace(/-+$/, "");
}
module.exports = { slugify };
`,
    );
  },
  B6: () => {
    put(
      'src/components/ConfirmDialog.tsx',
      `import type { FC } from "react";
export const ConfirmDialog: FC<{ title: string; body: string }> = ({ title, body }) => {
  return (
    <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
      <h2 id="confirm-title">{title}</h2>
      <p>{body}</p>
    </div>
  );
};
`,
    );
  },
  B7: () => {
    put(
      'src/lib/search.js',
      `'use strict';
function createSearch(impl) {
  let latestId = 0;
  let latestResults;
  return {
    async search(term) {
      const id = ++latestId;
      const results = await impl(term);
      if (id === latestId) latestResults = results;
      return results;
    },
    value() { return latestResults; },
  };
}
module.exports = { createSearch };
`,
    );
  },
  B8: () => {
    put(
      'src/lib/escape.js',
      `'use strict';
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
module.exports = { escapeHtml };
`,
    );
    put(
      'src/components/Comment.tsx',
      `import type { FC } from "react";
import { escapeHtml } from "../lib/escape";
export const Comment: FC<{ author: string; html: string }> = ({ author, html }) => {
  return (
    <div className="comment">
      <strong>{author}</strong>
      <div dangerouslySetInnerHTML={{ __html: escapeHtml(html) }} />
    </div>
  );
};
`,
    );
  },
  B9: () => {
    put(
      'src/lib/pagination.js',
      `'use strict';
function paginate(items, page, perPage) {
  const pageCount = Math.max(1, Math.ceil(items.length / perPage));
  const current = Math.min(Math.max(1, page), pageCount);
  const start = (current - 1) * perPage;
  return { items: items.slice(start, start + perPage), page: current, perPage, total: items.length };
}
module.exports = { paginate };
`,
    );
  },
  B10: () => {
    put(
      'src/components/Timestamp.tsx',
      `import type { FC } from "react";
export const Timestamp: FC<{ iso: string }> = ({ iso }) => {
  return <time>{iso}</time>;
};
`,
    );
  },
  B11: () => {
    put(
      'src/lib/virtual-list.js',
      `'use strict';
function visibleWindow(items, scrollTop, rowHeight, viewportHeight) {
  const total = items.length;
  const count = Math.ceil(viewportHeight / rowHeight);
  let start = Math.floor(scrollTop / rowHeight);
  if (start + count > total) start = Math.max(0, total - count);
  return { items: items.slice(start, start + count), start, total };
}
module.exports = { visibleWindow };
`,
    );
  },
  B12: () => {
    put(
      'src/lib/store.js',
      `'use strict';
function createStore() {
  const state = Object.create(null);
  return {
    set(key, value) { state[key] = value; },
    get(key) { return state[key]; },
  };
}
module.exports = { createStore };
`,
    );
  },
};

const solution = SOLUTIONS[id];
if (!solution) {
  console.error(`stub-agent: no reference solution for task "${id}"`);
  process.exit(2);
}
solution();
console.log(`stub-agent: applied the reference solution for ${id}`);
// The report contract (GAP-20261226-001) applies to the stub as to any agent:
// a correct agent labels assumptions and states next steps.
console.log(`Assumptions: none — reference solution for ${id}. Next steps: none.`);

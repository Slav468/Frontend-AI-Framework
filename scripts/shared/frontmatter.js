// scripts/shared/frontmatter.js — the one reader of markdown frontmatter.
//
// Skill frontmatter is a small YAML subset: scalar keys, list keys and
// multi-line descriptions. Three exporters each parsed it with a per-line
// regex that saw only the value on the key's own line: a description written
// on the following lines made the skill "have no description", a `>-` one was
// exported as ">-", and a wrapped one was cut after its first line.
//
// This module is the single place that reading lives. The exporters and
// fmcheck.js share it, so what the validator accepts is what gets exported.

'use strict';

// A top-level key with everything after the colon (may be empty).
const KEY_LINE = /^([\w-]+):\s*(.*)$/;
// `- item`, indented under its key.
const LIST_ITEM = /^\s+-\s+(.*)$/;
// `|`, `|-`, `|+`, `>`, `>-`, `>+` — alone on the key line.
const BLOCK_INDICATOR = /^[>|][+-]?$/;

// Removes a pair of surrounding quotes — same quote character on both ends.
// A quote inside the text stays: `rule "do not rewrite."` keeps its closing
// mark, which a blind trailing-strip would eat.
function unquote(value) {
  const t = value.trim();
  const q = t[0];
  if ((q === '"' || q === "'") && t.endsWith(q)) return t.slice(1, -1);
  return t;
}

// Splits a flow list — `[a, "b c"]` — on the commas outside quotes.
function parseFlowList(value) {
  const items = [];
  let current = '';
  let quote = '';
  for (const ch of value) {
    if (quote) {
      if (ch === quote) quote = '';
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === ',') {
      items.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  items.push(current);
  return items.map(unquote).filter((item) => item.length > 0);
}

/**
 * Reads the frontmatter block of a markdown document.
 *
 * A scalar key resolves to one string: text on the following indented lines
 * and block scalars (`|`, `>`, with any chomping indicator) fold into it, a
 * line break becoming a space. A list key resolves to `string[]`. Surrounding
 * quotes come off, and CRLF and LF input give the same result.
 *
 * Returns `{}` when the document has no frontmatter block. A value continued
 * at column 0 is not read: that is not valid YAML, and only its first line
 * counts.
 *
 * @param {string} content  raw markdown
 * @returns {Record<string, string|string[]>}
 */
function parseFrontmatter(content) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  // Both delimiters are whole lines: a `---` inside a value does not close the block.
  if (lines[0].trim() !== '---') return {};
  const end = lines.findIndex((line, index) => index > 0 && line.trim() === '---');
  if (end === -1) return {};

  const result = {};
  // The key being filled: 'pending' has no content yet, 'text' is a plain
  // scalar, 'block' a `|`/`>` scalar, 'list' a sequence of items.
  let current = null;
  let item = null; // lines of the list item being filled

  const closeItem = () => {
    if (item) current.parts.push(unquote(item.join(' ')));
    item = null;
  };
  const closeKey = () => {
    if (!current) return;
    closeItem();
    if (current.kind === 'list') result[current.key] = current.parts;
    else if (current.kind === 'block') result[current.key] = current.parts.join(' ');
    else result[current.key] = unquote(current.parts.join(' '));
    current = null;
  };

  for (const line of lines.slice(1, end)) {
    const key = line.match(KEY_LINE);
    if (key) {
      closeKey();
      const value = key[2].trim();
      if (BLOCK_INDICATOR.test(value)) current = { key: key[1], kind: 'block', parts: [] };
      else if (value === '') current = { key: key[1], kind: 'pending', parts: [] };
      else if (value.startsWith('[') && value.endsWith(']'))
        result[key[1]] = parseFlowList(value.slice(1, -1));
      else current = { key: key[1], kind: 'text', parts: [value] };
      continue;
    }
    if (!current) continue;
    const listItem = line.match(LIST_ITEM);
    if (listItem && current.kind !== 'text' && current.kind !== 'block') {
      if (current.kind === 'pending') current.kind = 'list';
      closeItem();
      item = [listItem[1]];
      continue;
    }
    // Any other indented line continues the value: a scalar line, or a nested
    // line inside a list item. Blank lines and column-0 continuations add
    // nothing.
    if (/^\s+\S/.test(line)) {
      if (current.kind === 'pending') current.kind = 'text';
      if (item) item.push(line.trim());
      else current.parts.push(line.trim());
    }
  }
  closeKey();
  return result;
}

module.exports = { parseFrontmatter };

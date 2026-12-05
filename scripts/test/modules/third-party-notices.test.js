// scripts/test/modules/third-party-notices.test.js
// Every skill that declares where it came from must agree with
// THIRD_PARTY_NOTICES.md, and the reverse.
//
// The notices said "Licenses were verified … each is MIT" while all 18 skills
// with a `source:` field still read `license: unknown - verify`, and ten of
// them had `source: unknown` that the notices did not mention at all. Two
// files, two stories. This test keeps them to one:
//
//   license: MIT              → `source` is a repository named in the notices
//   license: unknown - verify → the skill is listed under "Origin not identified"
//
// Anything else — an unlicensed skill that is not listed, a listed skill that
// no longer needs to be, a licence value nobody decided on — fails.
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS } = require('./helpers.js');
const { parseFrontmatter } = require(path.join(SCRIPTS, 'shared', 'frontmatter.js'));

function skillFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) skillFiles(full, out);
    else if (
      entry.name.endsWith('.md') &&
      entry.name !== 'README.md' &&
      entry.name !== 'CONTRACT.md'
    )
      out.push(full);
  }
  return out.sort();
}

const notices = fs
  .readFileSync(path.join(ROOT, 'THIRD_PARTY_NOTICES.md'), 'utf8')
  .replace(/\r\n/g, '\n');

/** Repositories named as `### N. owner/repo` in the notices. */
function noticeSources() {
  const sources = new Set();
  for (const m of notices.matchAll(/^### \d+\. ([\w.-]+\/[\w.-]+)\s*$/gm)) sources.add(m[1]);
  return sources;
}

/** Skill paths listed under the "Origin not identified" heading. */
function unidentifiedList() {
  const start = notices.indexOf('## Origin not identified');
  assert.ok(start !== -1, 'THIRD_PARTY_NOTICES.md must keep an "Origin not identified" section');
  const rest = notices.slice(start);
  const end = rest.indexOf('\n## ', 1);
  const body = end === -1 ? rest : rest.slice(0, end);
  return [...body.matchAll(/`(skills\/[^`]+\.md)`/g)].map((m) => m[1]);
}

/** [{ rel, source, license }] for every skill that declares either field. */
function declaredSkills() {
  return skillFiles(path.join(ROOT, 'skills'))
    .map((file) => ({ rel: path.relative(ROOT, file).split(path.sep).join('/'), file }))
    .map(({ rel, file }) => ({ rel, ...parseFrontmatter(fs.readFileSync(file, 'utf8')) }))
    .filter((s) => s.source != null || s.license != null)
    .map(({ rel, source, license }) => ({ rel, source, license }));
}

test('an MIT-licensed skill cites a repository the notices name', () => {
  const sources = noticeSources();
  assert.ok(sources.size > 0, 'no "### N. owner/repo" headings in THIRD_PARTY_NOTICES.md');
  const problems = [];
  for (const s of declaredSkills()) {
    if (s.source == null || s.license == null) {
      problems.push(`${s.rel}: source and license go together (${JSON.stringify(s)})`);
    } else if (s.license === 'MIT' && !sources.has(s.source)) {
      problems.push(
        `${s.rel}: license MIT but source "${s.source}" is not in THIRD_PARTY_NOTICES.md`,
      );
    } else if (s.license !== 'MIT' && s.license !== 'unknown - verify') {
      problems.push(`${s.rel}: undecided license value "${s.license}"`);
    }
  }
  assert.deepEqual(problems, [], problems.join('\n'));
});

test('a skill with an unknown origin is listed under "Origin not identified"', () => {
  const listed = new Set(unidentifiedList());
  const unlisted = declaredSkills()
    .filter((s) => s.license === 'unknown - verify' && !listed.has(s.rel))
    .map((s) => s.rel);
  assert.deepEqual(
    unlisted,
    [],
    'skill(s) with an unknown origin missing from THIRD_PARTY_NOTICES.md: ' + unlisted.join(', '),
  );
});

test('every skill listed as unidentified exists and still has an unknown origin', () => {
  const problems = [];
  for (const rel of unidentifiedList()) {
    const file = path.join(ROOT, rel);
    if (!fs.existsSync(file)) {
      problems.push(`${rel}: listed in THIRD_PARTY_NOTICES.md but does not exist`);
      continue;
    }
    const fm = parseFrontmatter(fs.readFileSync(file, 'utf8'));
    if (fm.source !== 'unknown' || fm.license !== 'unknown - verify')
      problems.push(
        `${rel}: listed as unidentified but reads source="${fm.source}", license="${fm.license}" — move it to its section`,
      );
  }
  assert.deepEqual(problems, [], problems.join('\n'));
});

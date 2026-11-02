#!/usr/bin/env node
// P10 security audit: static, conservative, no network access and no source mutation.
const fs = require('fs');
const path = require('path');
const policyIndex = require('./policy-index');
const ROOT = path.resolve(__dirname, '..');
// Directory names that are never scanned, whatever their depth.
const SKIP = new Set(['.git', 'node_modules', 'coverage']);
// Repository-relative directory paths that are never scanned. The evaluation
// results live in `docs/evals/results`; a name-only comparison looks for a
// top-level `evals` directory that does not exist, so the exclusion was dead
// and the generated results were scanned like any other source. The path is
// matched relative to the audited root, normalized to forward slashes so the
// same entry works on Windows and POSIX.
const SKIP_PATHS = new Set(['evals/results', 'docs/evals/results']);
const TEXT_EXT = new Set(['.js', '.json', '.md', '.yaml', '.yml', '.txt', '.sh', '.mjs', '.cjs']);
const patterns = [
    { id: 'PRIVATE_KEY', re: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/ },
    { id: 'AWS_ACCESS_KEY', re: /\bAKIA[0-9A-Z]{16}\b/ },
    {
        id: 'GENERIC_SECRET_ASSIGNMENT',
        re: /\b(?:api[_-]?key|secret|token|password)\s*[:=]\s*["'][^"']{12,}["']/i,
    },
];
function walk(root, dir, out = []) {
    for (const name of fs.readdirSync(dir)) {
        if (SKIP.has(name)) continue;
        const p = path.join(dir, name);
        const st = fs.statSync(p);
        if (st.isDirectory()) {
            const rel = path.relative(root, p).split(path.sep).join('/');
            if (SKIP_PATHS.has(rel)) continue;
            walk(root, p, out);
        } else if (TEXT_EXT.has(path.extname(name))) out.push(p);
    }
    return out;
}
function audit(root = ROOT) {
    const findings = [];
    for (const file of walk(root, root)) {
        const rel = path.relative(root, file);
        let text;
        try {
            text = fs.readFileSync(file, 'utf8');
        } catch {
            continue;
        }
        for (const p of patterns) {
            if (p.re.test(text)) findings.push({ severity: 'ERROR', rule: p.id, file: rel });
        }
        // `shell: true` is a finding only in executable code. A comment that names
        // it (to prohibit it) or a document that explains the rule is not a usage;
        // flagging those is a false positive that trains readers to ignore the WARN.
        // So strip line comments and apply this rule to code files only — the same
        // comment-stripping the repo's own guard uses in agent-fallback-security.
        if (/\.(js|mjs|cjs)$/.test(rel) && !/runtime\.js$/.test(rel)) {
            const code = text
                .split('\n')
                .filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l))
                .join('\n');
            if (/child_process/.test(code) && /shell:\s*true/.test(code)) {
                findings.push({ severity: 'WARN', rule: 'SHELL_TRUE_REVIEW', file: rel });
            }
        }
    }
    // Every finding names the canonical document that defines the rule it violates.
    // Without that, a reported id is only meaningful inside this file, and neither
    // the reader nor an agent can look up what the rule actually requires.
    policyIndex.annotateAll(findings);
    return {
        schemaVersion: 1,
        status: findings.some((x) => x.severity === 'ERROR')
            ? 'FAIL'
            : findings.length
              ? 'WARN'
              : 'PASS',
        findings,
    };
}
if (require.main === module) {
    const r = audit();
    console.log(JSON.stringify(r, null, 2));
    process.exit(r.status === 'FAIL' ? 1 : 0);
}
module.exports = { audit };

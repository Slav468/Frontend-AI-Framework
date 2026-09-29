#!/usr/bin/env node
// P10 security audit: static, conservative, no network access and no source mutation.
const fs = require('fs');
const path = require('path');
const policyIndex = require('./policy-index');
const ROOT = path.resolve(__dirname, '..');
const SKIP = new Set(['.git', 'node_modules', 'coverage', 'evals/results']);
const TEXT_EXT = new Set(['.js','.json','.md','.yaml','.yml','.txt','.sh','.mjs','.cjs']);
const patterns = [
  { id:'PRIVATE_KEY', re:/-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/ },
  { id:'AWS_ACCESS_KEY', re:/\bAKIA[0-9A-Z]{16}\b/ },
  { id:'GENERIC_SECRET_ASSIGNMENT', re:/\b(?:api[_-]?key|secret|token|password)\s*[:=]\s*["'][^"']{12,}["']/i }
];
function walk(dir, out=[]) {
  for (const name of fs.readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = path.join(dir,name); const st = fs.statSync(p);
    if (st.isDirectory()) walk(p,out); else if (TEXT_EXT.has(path.extname(name))) out.push(p);
  }
  return out;
}
function audit(root=ROOT) {
  const findings=[];
  for (const file of walk(root)) {
    const rel=path.relative(root,file); let text;
    try { text=fs.readFileSync(file,'utf8'); } catch { continue; }
    for (const p of patterns) {
      if (p.re.test(text)) findings.push({ severity:'ERROR', rule:p.id, file:rel });
    }
    if (/child_process/.test(text) && /shell:\s*true/.test(text) && !/runtime\.js$/.test(rel)) {
      findings.push({ severity:'WARN', rule:'SHELL_TRUE_REVIEW', file:rel });
    }
  }
  // Every finding names the canonical document that defines the rule it violates.
  // Without that, a reported id is only meaningful inside this file, and neither
  // the reader nor an agent can look up what the rule actually requires.
  policyIndex.annotateAll(findings);
  return { schemaVersion:1, status: findings.some(x=>x.severity==='ERROR')?'FAIL':findings.length?'WARN':'PASS', findings };
}
if (require.main===module) { const r=audit(); console.log(JSON.stringify(r,null,2)); process.exit(r.status==='FAIL'?1:0); }
module.exports={audit};

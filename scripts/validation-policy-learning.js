#!/usr/bin/env node
// FAIF v2.13 — Validation Policy Learning.
// Converts accepted project decisions + recurring regression evidence into explicit,
// explainable validation policies. Recommendations never weaken required validation.
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const CONFIG = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'validation-policy-learning-v2.json'), 'utf8'));
const registry = require('./regression-registry');

function walk(dir) { if (!fs.existsSync(dir)) return []; const out=[]; for (const e of fs.readdirSync(dir,{withFileTypes:true})) { const p=path.join(dir,e.name); if(e.isDirectory()) out.push(...walk(p)); else if(e.name.endsWith('.md')) out.push(p); } return out; }
function fm(file) { const t=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n'); const m=t.match(/^---\n([\s\S]*?)\n---\n/); const f={}; if(m) for(const line of m[1].split('\n')) { const x=line.match(/^(\w+):\s*(.*)$/); if(x) f[x[1]]=x[2].replace(/^['"]|['"]$/g,''); } return {file,text:t,title:(t.match(/^#\s+(.+)$/m)||[])[1]||path.basename(file,'.md'),frontmatter:f}; }
function decisions(root) { return walk(path.join(root,CONFIG.memoryRoot,'decisions')).map(fm).filter(x=>x.frontmatter.status==='active'); }
function build(root) {
  const reg=registry.buildRegistry(root);
  const policies=[];
  for(const d of decisions(root)) {
    if(d.frontmatter.confidence && d.frontmatter.confidence !== CONFIG.minDecisionConfidence) continue;
    const profiles=registryProfiles(d).slice(0,CONFIG.maxProfilesPerPolicy);
    if(profiles.length) policies.push({id:`decision:${d.frontmatter.id||path.basename(d.file)}`,source:path.relative(root,d.file),type:'decision',profiles,reason:`Accepted decision: ${d.title}`});
  }
  for(const r of reg.regressions.filter(x=>x.recurring && x.occurrences>=CONFIG.minRegressionOccurrences)) {
    policies.push({id:`regression:${r.fingerprint}`,source:r.sources.slice(0,5),type:'recurring-regression',profiles:r.targetedValidation.slice(0,CONFIG.maxProfilesPerPolicy),reason:`Recurring regression evidence (${r.occurrences} occurrences): ${r.title}`});
  }
  const merged=new Map();
  for(const p of policies) { const key=p.profiles.slice().sort().join('|'); const existing=merged.get(key); if(existing) { existing.sources=[...(Array.isArray(existing.sources)?existing.sources:[existing.sources]),...(Array.isArray(p.sources)?p.sources:[p.sources])].slice(0,10); existing.reasons=[...(existing.reasons||[existing.reason]),p.reason]; } else merged.set(key,{...p,reasons:[p.reason]}); }
  return {schemaVersion:1,engine:CONFIG.engine,generatedAt:new Date().toISOString(),policies:[...merged.values()].slice(0,CONFIG.maxPolicies),summary:{acceptedDecisions:decisions(root).filter(d=>!d.frontmatter.confidence||d.frontmatter.confidence===CONFIG.minDecisionConfidence).length,recurringRegressions:reg.regressions.filter(x=>x.recurring).length,policies:merged.size}};
}
function registryProfiles(d) {
  const hay=`${d.title} ${d.text}`.toLowerCase(); const map={authentication:/auth|login|logout|session|permission|role|middleware/,routing:/route|router|navigation|redirect|middleware/,forms:/form|input|select|dropdown|validation/,state:/state|store|zustand|redux|context|cache/,api:/api|fetch|request|endpoint|mutation/,ui:/component|button|modal|render|accessib/,styling:/css|scss|style|tailwind|responsive|layout/};
  const p=[]; for(const [k,re] of Object.entries(map)) if(re.test(hay)) p.push(k); return p.length?p:['regression'];
}
function save(root, report) { const dir=path.join(root,CONFIG.stateRoot); fs.mkdirSync(dir,{recursive:true}); fs.writeFileSync(path.join(dir,CONFIG.policyFile),JSON.stringify(report,null,2)+'\n'); return path.join(dir,CONFIG.policyFile); }
function validate(root) { const r=build(root); const problems=[]; for(const p of r.policies) if(!p.profiles.length) problems.push(`policy ${p.id} has no profiles`); return {status:problems.length?'FAIL':'PASS',policies:r.policies.length,problems}; }
function main(){const args=process.argv.slice(2); const root=path.resolve((args.find(a=>a.startsWith('--project='))||'').slice(10)||process.cwd()); const command=args[0]||'build'; const report=build(root); if(command==='validate'){console.log(JSON.stringify(validate(root),null,2)); return;} if(args.includes('--save')) save(root,report); console.log(JSON.stringify(report,null,2));}
if(require.main===module) main();
module.exports={build,save,validate,registryProfiles};

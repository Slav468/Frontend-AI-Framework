#!/usr/bin/env node
// FAIF v2.17 — Evidence Provenance Reconciliation.
// Reconciles evidence references across provenance, runtime and experiments.
// Missing sources are unresolved evidence, never inferred evidence.
const fs=require('fs'); const path=require('path');
const CONFIG=JSON.parse(fs.readFileSync(path.join(__dirname,'..','config','provenance-reconciliation-v2.json'),'utf8'));
const provenance=require('./evidence-provenance'); const counterfactual=require('./counterfactual-validation');
function projectOf(a){return path.resolve((a.find(x=>x.startsWith('--project='))||'').slice(10)||process.cwd());}
function events(p){const f=path.join(p,'.faif','runtime-events.jsonl');if(!fs.existsSync(f))return[];return fs.readFileSync(f,'utf8').split(/\r?\n/).filter(Boolean).slice(-CONFIG.maxRecords).flatMap(x=>{try{return[JSON.parse(x)]}catch{return[]}})}
function reconcile(p){const rows=provenance.read(p), known=new Set(rows.map(r=>r.id));for(const e of events(p))known.add(`runtime:${e.at}`);const exps=counterfactual.read(p);for(const e of exps)known.add(e.id);const problems=[], unresolved=[];for(const r of rows){if(r.claimLevel==='inferred'&&r.sourceId&&!known.has(r.sourceId)){problems.push(`${r.id}: source ${r.sourceId} not found`);unresolved.push(r.id);}if(CONFIG.requireTaskMatchForDerived&&r.claimLevel==='inferred'&&r.sourceId){const src=rows.find(x=>x.id===r.sourceId);if(src&&src.task&&r.task&&src.task!==r.task)problems.push(`${r.id}: derived evidence task does not match source task`);}}for(const e of exps){if(e.sourceId&&!known.has(e.sourceId))problems.push(`${e.id}: source ${e.sourceId} not found`);}return{schemaVersion:1,engine:CONFIG.engine,generatedAt:new Date().toISOString(),status:problems.length?'WARN':'PASS',summary:{provenanceRecords:rows.length,experiments:exps.length,knownSources:known.size,unresolved:unresolved.length},problems,policy:{unresolved:CONFIG.unresolvedPolicy,causalClaims:'never inferred'}};}
function validate(p){const r=reconcile(p);return{status:r.problems.length?'FAIL':'PASS',summary:r.summary,problems:r.problems};}
function main(){const a=process.argv.slice(2),p=projectOf(a),r=reconcile(p);console.log(JSON.stringify(r,null,2));if(a.includes('--validate')){const v=validate(p);console.log(JSON.stringify(v,null,2));if(v.status==='FAIL')process.exit(1);}}
if(require.main===module)main();module.exports={reconcile,validate};

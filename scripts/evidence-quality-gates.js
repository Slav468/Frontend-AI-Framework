#!/usr/bin/env node
// FAIF v2.19 — Evidence Quality Gates.
// Combines provenance, reproducibility and outcome sufficiency into an advisory gate.
const fs=require('fs'); const path=require('path');
const CONFIG=JSON.parse(fs.readFileSync(path.join(__dirname,'..','config','evidence-quality-gates-v2.json'),'utf8'));
const provenance=require('./provenance-reconciliation');
const reproducibility=require('./experiment-reproducibility');
const statistics=require('./statistical-outcome-analysis');
function projectOf(a){return path.resolve((a.find(x=>x.startsWith('--project='))||'').slice(10)||process.cwd());}
function analyse(p){const prov=provenance.reconcile(p), rep=reproducibility.analyse(p), stats=statistics.analyse(p);const gates=[];gates.push({name:'provenance',status:prov.status,blocking:prov.status==='FAIL'});gates.push({name:'reproducibility',status:rep.summary.nonReproducibleGroups?'WARN':'PASS',blocking:false});const sufficient=stats.experiments.every(e=>e.variants.every(v=>v.sufficient));gates.push({name:'sample-sufficiency',status:sufficient?'PASS':'WARN',blocking:false});const unresolved=prov.summary?.unresolved||0;gates.push({name:'unresolved-evidence',status:unresolved<=CONFIG.maxUnresolved?'PASS':'FAIL',blocking:unresolved>CONFIG.maxUnresolved});const status=gates.some(g=>g.status==='FAIL'&&g.blocking)?'FAIL':gates.some(g=>g.status==='WARN')?'WARN':'PASS';return{schemaVersion:1,engine:CONFIG.engine,status,gates,summary:{experiments:stats.experiments.length,observations:stats.summary.observations,sufficientExperiments:stats.summary.sufficientExperiments,reproducibleGroups:rep.summary.reproducibleGroups,unresolved},promotion:'ADVISORY_ONLY',causalClaim:'NONE'};}
function validate(p){const r=analyse(p),problems=[];if(r.causalClaim!=='NONE')problems.push('causal claim is prohibited');if(r.promotion!=='ADVISORY_ONLY')problems.push('promotion must remain advisory');for(const g of r.gates)if(!['PASS','WARN','FAIL'].includes(g.status))problems.push(`${g.name}: invalid status`);return{status:problems.length?'FAIL':'PASS',gateStatus:r.status,problems};}
function main(){const a=process.argv.slice(2),p=projectOf(a),r=analyse(p);console.log(JSON.stringify(r,null,2));if(a.includes('--validate')){const v=validate(p);console.log(JSON.stringify(v,null,2));if(v.status==='FAIL')process.exit(1)}}
if(require.main===module)main();module.exports={analyse,validate};

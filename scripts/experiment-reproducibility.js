#!/usr/bin/env node
// FAIF v2.19 — Experiment Reproducibility.
// Reconciles execution records into replication groups without claiming causality.
const fs=require('fs'); const path=require('path'); const crypto=require('crypto');
const CONFIG=JSON.parse(fs.readFileSync(path.join(__dirname,'..','config','reproducibility-v2.json'),'utf8'));
const execution=require('./experiment-execution');
function projectOf(a){return path.resolve((a.find(x=>x.startsWith('--project='))||'').slice(10)||process.cwd());}
function hash(s){return crypto.createHash('sha256').update(String(s)).digest('hex').slice(0,16)}
function fingerprint(r){return hash([r.experimentId,r.task,r.variant,r.repositoryStateHash,r.environmentId,r.commandFingerprint,r.inputFingerprint].join('|'));}
function analyse(p){const rows=execution.read(p);const groups=new Map();for(const r of rows){const key=[r.experimentId,r.variant,r.task].join('|');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r)}const replications=[];for(const [key,rs] of groups){const base=rs[0], mismatches=[];for(const r of rs.slice(1)){for(const [k,flag] of [['repositoryStateHash','requireSameRepositoryStateForReplication'],['task','requireSameTaskForReplication'],['commandFingerprint','requireSameCommandFingerprintForReplication']])if(CONFIG[flag]&&r[k]!==base[k])mismatches.push(`${r.id}: ${k} differs`);}replications.push({key,experimentId:base.experimentId,variant:base.variant,observations:rs.length,runIds:[...new Set(rs.map(r=>r.runId))],replicationFingerprint:fingerprint(base),reproducible:mismatches.length===0&&rs.length>0,mismatches});}return{schemaVersion:1,engine:CONFIG.engine,replications,summary:{groups:replications.length,reproducibleGroups:replications.filter(x=>x.reproducible).length,nonReproducibleGroups:replications.filter(x=>!x.reproducible).length,observations:rows.length},causalClaim:'NONE'};}
function validate(p){const r=analyse(p),problems=[];if(r.causalClaim!=='NONE')problems.push('causal claim is prohibited');for(const g of r.replications)for(const m of g.mismatches)problems.push(`${g.key}: ${m}`);return{status:problems.length?'FAIL':'PASS',summary:r.summary,problems};}
function main(){const a=process.argv.slice(2),p=projectOf(a),r=analyse(p);console.log(JSON.stringify(r,null,2));if(a.includes('--validate')){const v=validate(p);console.log(JSON.stringify(v,null,2));if(v.status==='FAIL')process.exit(1)}}
if(require.main===module)main();module.exports={analyse,validate,fingerprint};

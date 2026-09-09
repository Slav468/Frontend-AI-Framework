#!/usr/bin/env node
// FAIF v2.22 — Evidence Archive Index.
// Indexes explicit archival approval events without deleting or rewriting evidence.
const fs=require('fs'); const path=require('path');
const CONFIG=JSON.parse(fs.readFileSync(path.join(__dirname,'..','config','evidence-archive-index-v2.json'),'utf8'));
const execution=require('./experiment-execution');
function projectOf(a){return path.resolve((a.find(x=>x.startsWith('--project='))||'').slice(10)||process.cwd());}
function retentionRows(p){const f=path.join(p,CONFIG.root,CONFIG.retentionFile);if(!fs.existsSync(f))return[];return fs.readFileSync(f,'utf8').split(/\r?\n/).filter(Boolean).slice(-CONFIG.maxRecords).flatMap(x=>{try{return[JSON.parse(x)]}catch{return[]}})}
function build(p){const exec=new Map(execution.read(p).map(x=>[x.id,x]));const events=retentionRows(p).filter(x=>x.type==='ARCHIVE_APPROVAL'&&x.approved===true);const items=[];const seen=new Set();for(const e of events){for(const x of e.items||[]){if(seen.has(x.id))continue;seen.add(x.id);items.push({indexId:`archive-${x.id}`,executionId:x.id,experimentId:x.experimentId,variant:x.variant,archivedAt:x.archivedAt||e.generatedAt||null,approvalRecordedAt:e.generatedAt||e.at||null,sourceEvent:'ARCHIVE_APPROVAL',executionExists:exec.has(x.id),causalClaim:'NONE'});}}return{schemaVersion:1,engine:CONFIG.engine,generatedAt:new Date().toISOString(),items,summary:{entries:items.length,validReferences:items.filter(x=>x.executionExists).length,orphanReferences:items.filter(x=>!x.executionExists).length},mutationPolicy:'INDEX_ONLY',causalClaim:'NONE'};}
function save(p,r){const f=path.join(p,CONFIG.root,CONFIG.indexFile);fs.mkdirSync(path.dirname(f),{recursive:true});fs.appendFileSync(f,JSON.stringify(r)+'\n');return r;}
function validate(p){const r=build(p),problems=[];if(r.causalClaim!=='NONE')problems.push('causal claim is prohibited');if(r.mutationPolicy!=='INDEX_ONLY')problems.push('index mutation policy mismatch');for(const x of r.items){if(!x.executionId)problems.push('missing execution reference');if(!x.executionExists)problems.push(`${x.indexId}: orphan execution reference`);}return{status:problems.length?'FAIL':'PASS',summary:r.summary,problems};}
function main(){const a=process.argv.slice(2),p=projectOf(a),r=build(p);if(a.includes('--validate')){const v=validate(p);console.log(JSON.stringify(v,null,2));if(v.status==='FAIL')process.exit(1);return}if(a.includes('--save'))save(p,r);console.log(JSON.stringify(r,null,2));}
if(require.main===module)main();module.exports={retentionRows,build,save,validate};

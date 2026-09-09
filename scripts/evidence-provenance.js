#!/usr/bin/env node
// FAIF v2.16 — Evidence Provenance.
// Records where evidence came from and prevents derived claims from losing their source.
const fs = require('fs'); const path = require('path');
const CONFIG = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'config', 'evidence-provenance-v2.json'), 'utf8'));
function projectOf(args){return path.resolve((args.find(a=>a.startsWith('--project='))||'').slice(10)||process.cwd());}
function file(project){return path.join(project, CONFIG.root, CONFIG.recordFile);}
function read(project){const f=file(project); if(!fs.existsSync(f)) return []; return fs.readFileSync(f,'utf8').split(/\r?\n/).filter(Boolean).slice(-CONFIG.maxRecords).flatMap(x=>{try{return [JSON.parse(x)]}catch{return []}});}
function clip(v){return String(v??'').slice(0,CONFIG.maxFieldChars)}
function record(project, input={}){
  const type=CONFIG.provenanceTypes.includes(input.provenanceType)?input.provenanceType:'manual';
  const claim=CONFIG.claimLevels.includes(input.claimLevel)?input.claimLevel:'observed';
  if(CONFIG.requireSourceForDerived && claim==='inferred' && !input.sourceId) throw new Error('inferred evidence requires --source-id');
  const r={schemaVersion:1,id:`prov-${Date.now()}-${Math.random().toString(16).slice(2,8)}`,at:new Date().toISOString(),provenanceType:type,claimLevel:claim,sourceId:clip(input.sourceId||''),task:clip(input.task||''),eventType:clip(input.eventType||''),subject:clip(input.subject||''),value:input.value===undefined?null:input.value,metadata:input.metadata||{}};
  fs.mkdirSync(path.dirname(file(project)),{recursive:true}); fs.appendFileSync(file(project),JSON.stringify(r)+'\n'); return r;
}
function summarize(project){const rows=read(project); return {schemaVersion:1,engine:CONFIG.engine,records:rows.length,byProvenance:Object.fromEntries(CONFIG.provenanceTypes.map(x=>[x,rows.filter(r=>r.provenanceType===x).length])),byClaim:Object.fromEntries(CONFIG.claimLevels.map(x=>[x,rows.filter(r=>r.claimLevel===x).length])),derivedWithoutSource:rows.filter(r=>r.claimLevel==='inferred'&&!r.sourceId).length};}
function validate(project){const rows=read(project), problems=[]; for(const r of rows){if(!r.id||!r.at) problems.push('record missing id/at'); if(!CONFIG.provenanceTypes.includes(r.provenanceType)) problems.push(`unknown provenance type: ${r.provenanceType}`); if(!CONFIG.claimLevels.includes(r.claimLevel)) problems.push(`unknown claim level: ${r.claimLevel}`); if(CONFIG.requireSourceForDerived&&r.claimLevel==='inferred'&&!r.sourceId) problems.push(`${r.id}: inferred claim has no source`);} return {status:problems.length?'FAIL':'PASS',records:rows.length,problems};}
function main(){const a=process.argv.slice(2),p=projectOf(a); if(a.includes('record')){const get=k=>a.find(x=>x.startsWith(`--${k}=`))?.slice(k.length+3); const r=record(p,{provenanceType:get('provenance')||'manual',claimLevel:get('claim')||'observed',sourceId:get('source-id'),task:get('task'),eventType:get('event'),subject:get('subject'),value:get('value')}); console.log(JSON.stringify(r,null,2));return;} if(a.includes('validate')) console.log(JSON.stringify(validate(p),null,2)); else console.log(JSON.stringify(summarize(p),null,2));}
if(require.main===module)main(); module.exports={read,record,summarize,validate};

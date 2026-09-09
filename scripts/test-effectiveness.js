#!/usr/bin/env node
// FAIF v2.14 — Test Effectiveness. Reports observed prevention, never inferred test existence.
const fs=require('fs');const path=require('path');const attribution=require('./validation-outcome-attribution');const CONFIG=require('../config/test-effectiveness-v2.json');
function build(project){const rows=attribution.aggregate(project).filter(x=>x.testAdded);return{schemaVersion:1,engine:CONFIG.engine,generatedAt:new Date().toISOString(),items:rows.map(r=>({...r,status:r.effectivenessObservations>=CONFIG.minObservations?(r.effectiveness>=0.5?'EFFECTIVE':'INEFFECTIVE'):'INSUFFICIENT_EVIDENCE'})),summary:{testsObserved:rows.length,effective:rows.filter(r=>r.status==='EFFECTIVE').length}}}
function validate(project){const r=build(project);return{status:r.items.every(x=>x.effectiveness===null||x.effectiveness>=0&&x.effectiveness<=1)?'PASS':'FAIL',problems:[]}}
if(require.main===module){const a=process.argv.slice(2),p=path.resolve((a.find(x=>x.startsWith('--project='))||'').slice(10)||process.cwd()),r=build(p);if(a.includes('--validate'))console.log(JSON.stringify(validate(p),null,2));else console.log(JSON.stringify(r,null,2))}module.exports={build,validate};

#!/usr/bin/env node
const {spawnSync}=require('child_process'); const path=require('path'); const ROOT=path.resolve(__dirname,'..');
const gates=[['security','security-audit.js'],['resource','resource-limits.js'],['architecture','architecture-audit.js'],['large-repo','large-repo-smoke.js'],['integration','integration-suite.js']];
const results=[];
for(const [name,script] of gates){const r=spawnSync(process.execPath,[path.join(ROOT,'scripts',script)],{cwd:ROOT,encoding:'utf8'}); results.push({name,status:r.status===0?'PASS':'FAIL',stdout:r.stdout.trim().slice(-4000),stderr:r.stderr.trim().slice(-2000)});}
const pass=results.every(x=>x.status==='PASS'); console.log(JSON.stringify({schemaVersion:1,status:pass?'PASS':'FAIL',gates:results},null,2)); process.exit(pass?0:1);

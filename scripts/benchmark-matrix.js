#!/usr/bin/env node
// benchmark-matrix.js — repeated baseline-vs-FAIF benchmark orchestration.
// It delegates actual coding to explicitly supplied agent commands; it never fabricates results.
const fs = require('fs');
const crypto = require('crypto');
const path = require('path');
const { spawnSync } = require('child_process');
const { tokenize } = require('./secure-command');
const ROOT = path.resolve(__dirname, '..');
const RUNTIME_CONFIG = load(path.join(ROOT, 'config/runtime-v2.json'));
function arg(name, fallback = null) { const p = `${name}=`; const hit = process.argv.find(a => a.startsWith(p)); return hit ? hit.slice(p.length) : fallback; }
function flag(name) { return process.argv.includes(name); }
function load(file) { return JSON.parse(fs.readFileSync(file, 'utf8')); }

function fingerprint(dir) {
  const hash = crypto.createHash('sha256');
  function walk(current) {
    for (const name of fs.readdirSync(current).sort()) {
      if (name === '.faif' || name === 'node_modules' || name === '.git') continue;
      const full = path.join(current, name); const st = fs.statSync(full);
      if (st.isDirectory()) walk(full); else { hash.update(path.relative(dir, full)); hash.update(fs.readFileSync(full)); }
    }
  }
  walk(dir); return hash.digest('hex');
}
function runtimeEvidence(project) {
  const stateFile = path.join(project, RUNTIME_CONFIG.stateFile);
  const eventsFile = path.join(project, RUNTIME_CONFIG.eventsFile);
  let state = null; let events = [];
  try { if (fs.existsSync(stateFile)) state = load(stateFile); } catch {}
  try { if (fs.existsSync(eventsFile)) events = fs.readFileSync(eventsFile,'utf8').split('\n').filter(Boolean).map(x=>JSON.parse(x)); } catch {}
  const runId = state?.runId || null;
  const correlated = runId ? events.filter(e => e.runId === runId) : [];
  return { runId, stateSchemaVersion: state?.schemaVersion ?? null, eventCount: correlated.length, hasStart: correlated.some(e=>e.type==='runtime.start'), hasRouted: correlated.some(e=>e.type==='runtime.routed'), hasComplete: correlated.some(e=>e.type==='runtime.complete'), hasFailed: correlated.some(e=>e.type==='runtime.failed') };
}
function avg(xs) { const v = xs.filter(Number.isFinite); return v.length ? Number((v.reduce((a,b)=>a+b,0)/v.length).toFixed(2)) : null; }
function median(xs) { const v = xs.filter(Number.isFinite).sort((a,b)=>a-b); if (!v.length) return null; const m=Math.floor(v.length/2); return v.length%2?v[m]:Number(((v[m-1]+v[m])/2).toFixed(2)); }
function render(cmd, task, project, result) { return cmd.replaceAll('{task}', task).replaceAll('{project}', project).replaceAll('{result}', result); }
function run(cmd, cwd) { const s=Date.now(); const [file,...args]=tokenize(cmd); const r=spawnSync(file,args,{cwd,encoding:'utf8',timeout:30*60*1000,maxBuffer:16*1024*1024}); return {exitCode:r.status,durationMs:Date.now()-s,stdout:(r.stdout||'').slice(-6000),stderr:(r.stderr||'').slice(-6000)}; }
function metrics(resultPath) { if (!fs.existsSync(resultPath)) return null; try { const s=load(resultPath); const a=s.attempts?.at(-1)||{}; const contextMetrics=s.context?.metrics||s.contextMetrics||null; return {status:s.status||'UNKNOWN',verification:a.verification?.status||'UNKNOWN',selfReview:a.selfReview?.status||'UNKNOWN',attempts:s.attempts?.length||0,changedFiles:s.impact?.changedFiles?.length||0,contextTokens:s.route?.budget?.estimatedTokens??s.context?.budget?.estimatedTokens??null,contextEfficiency:contextMetrics?.quality?.contextEfficiency??null,contextCoverage:contextMetrics?.coverage?.signalCoverage??null,decisionTraceSchema:s.decisionTrace?.schemaVersion??s.route?.decisionTrace?.schemaVersion??null,verificationMetrics:s.verificationMetrics||a.verificationMetrics||null}; } catch { return null; } }
function main(){
  const manifest=load(path.resolve(ROOT,arg('--manifest','benchmarks/tasks.json')));
  const profiles=load(path.resolve(ROOT,arg('--agents','benchmarks/agents.example.json')));
  const reps=Number(arg('--repetitions',profiles.repetitions||3));
  if (!Number.isInteger(reps) || reps < 1) throw new Error('--repetitions must be a positive integer');
  const checkOnly=flag('--check');
  const missing=[];
  for (const variant of ['baseline','faif']) {
    const command=profiles.agents?.[variant]?.command;
    if (!command || command.startsWith('YOUR_')) missing.push(`${variant}: command is not configured`);
    else for (const placeholder of ['{task}','{project}']) if (!command.includes(placeholder)) missing.push(`${variant}: command must include ${placeholder}`);
  }
  if (checkOnly) {
    if (missing.length) { console.error(`Benchmark matrix preflight failed\n- ${missing.join('\n- ')}`); process.exit(2); }
    console.log(`Benchmark matrix preflight OK: ${reps} repetitions, ${manifest.tasks?.length||0} tasks, baseline + FAIF commands configured.`);
    return;
  }
  const execute=flag('--execute');
  const out=path.resolve(ROOT,arg('--output',`.faif/benchmarks/matrix-${new Date().toISOString().replace(/[:.]/g,'-')}`));
  fs.mkdirSync(out,{recursive:true});
  const report={schemaVersion:2,mode:execute?'execute':'plan',repetitions:reps,startedAt:new Date().toISOString(),runtimeStateFile:RUNTIME_CONFIG.stateFile,runs:[]};
  for(const task of manifest.tasks||[]) for(let rep=1;rep<=reps;rep++) for(const variant of ['baseline','faif']){
    const command=profiles.agents?.[variant]?.command;
    const dir=path.join(out,`${task.id}-${variant}-r${rep}`);
    fs.rmSync(dir,{recursive:true,force:true});
    fs.mkdirSync(dir,{recursive:true});
    const source=path.resolve(ROOT,task.project);
    if(!fs.existsSync(source)) throw new Error(`Benchmark project not found: ${task.project}`);
    fs.cpSync(source,dir,{recursive:true});
    const result=path.join(dir,RUNTIME_CONFIG.stateFile);
    const row={taskId:task.id,variant,rep,project:dir,sourceProject:task.project,sourceFingerprint:fingerprint(source)};
    if(!execute||!command||command.startsWith('YOUR_')) { row.status='NOT_RUN'; row.reason=!execute?'plan-only':'agent-command-not-configured'; report.runs.push(row); continue; }
    const r=run(render(command,task.task,dir,result),dir); row.status=r.exitCode===0?'COMMAND_PASS':'COMMAND_FAIL'; row.commandResult=r; row.metrics=metrics(result); row.runtimeEvidence=runtimeEvidence(dir); report.runs.push(row);
  }
  const comparable=[]; for(const task of manifest.tasks||[]) for(let rep=1;rep<=reps;rep++){const b=report.runs.find(x=>x.taskId===task.id&&x.rep===rep&&x.variant==='baseline');const f=report.runs.find(x=>x.taskId===task.id&&x.rep===rep&&x.variant==='faif');if(b?.metrics&&f?.metrics) comparable.push({taskId:task.id,rep,b,f});}
  const summarize=v=>{const rows=comparable.map(x=>x[v].metrics);return {verificationPassRate:rows.length?Number((rows.filter(x=>x.verification==='PASS').length/rows.length).toFixed(3)):null,avgAttempts:avg(rows.map(x=>x.attempts)),medianAttempts:median(rows.map(x=>x.attempts)),avgChangedFiles:avg(rows.map(x=>x.changedFiles)),medianChangedFiles:median(rows.map(x=>x.changedFiles)),avgContextTokens:avg(rows.map(x=>x.contextTokens)),avgContextEfficiency:avg(rows.map(x=>x.contextEfficiency)),avgContextCoverage:avg(rows.map(x=>x.contextCoverage)),decisionTraceCoverage:rows.length?Number((rows.filter(x=>x.decisionTraceSchema===1).length/rows.length).toFixed(3)):null,verificationGatePassRate:avg(rows.map(x=>x.verificationMetrics?.gatePassRate)),reworkRate:rows.length?Number((rows.filter(x=>x.attempts>1||x.verificationMetrics?.reworkExecuted).length/rows.length).toFixed(3)):null,evidenceCompleteness:avg(rows.map(x=>x.verificationMetrics?.evidenceCompleteness)),acceptanceGateRate:rows.length?Number((rows.filter(x=>x.verificationMetrics?.acceptanceGate).length/rows.length).toFixed(3)):null};};
  report.summary={totalRuns:report.runs.length,comparablePairs:comparable.length,baseline:summarize('b'),faif:summarize('f')};
  report.finishedAt=new Date().toISOString(); fs.writeFileSync(path.join(out,'matrix-report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(`FAIF benchmark matrix ${report.mode}: ${report.runs.length} runs, ${comparable.length} comparable pairs`); console.log(`Report: ${path.relative(ROOT,path.join(out,'matrix-report.json'))}`);
}
if(require.main===module)main();

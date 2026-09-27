// Verification -> Judge -> Rework orchestration loop.
// FAIF does not mutate source code itself. A caller supplies --rework-command;
// the command is responsible for asking the coding agent to apply the evidence.

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { tokenize, resolveSpawn } = require('./secure-command');
const { buildReport } = require('./verification');
const { judge } = require('./verification-judge');

const ROOT = path.resolve(__dirname, '..');
const CONFIG = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'verification-v2.json'), 'utf8'));
function arg(name, fallback=null){ const p=`${name}=`; const x=process.argv.find(a=>a.startsWith(p)); return x?x.slice(p.length):fallback; }
function flag(name){ return process.argv.includes(name); }
function runShell(command,cwd){ const [program,...rest]=tokenize(command); const {file,args}=resolveSpawn(program,rest); return spawnSync(file,args,{cwd,encoding:'utf8',maxBuffer:4*1024*1024}); }
function gitDiffText(root){ const r=spawnSync('git',['diff','HEAD','--'],{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024}); return r.status===0?r.stdout:''; }

async function run(root, task, opts={}) {
  const maxAttempts=Number(opts.maxAttempts||CONFIG.rework.maxAttempts);
  const attempts=[];
  for(let attempt=1;attempt<=maxAttempts;attempt++){
    const verification=buildReport(root,task,{noRun:false,maxFiles:opts.maxFiles||12});
    const evidence={task,verification,diff:gitDiffText(root)};
    const row={attempt,verification};
    if(verification.status==='FAIL' && CONFIG.rework.stopOnDeterministicFail){
      row.judge={verdict:'REWORK',score:0,issues:['Deterministic verification failed; deterministic evidence is authoritative.'],reasoning_summary:'Fix deterministic verification failures before accepting the implementation.'};
    } else if(opts.judge){
      try { row.judge=await judge(evidence,{provider:opts.provider,model:opts.model}); }
      catch(err){ row.judge={verdict:'INSUFFICIENT_EVIDENCE',score:0,issues:[err.message],reasoning_summary:'Judge unavailable.'}; }
    } else {
      row.judge={verdict:verification.status==='PASS'?'PASS':'INSUFFICIENT_EVIDENCE',score:verification.status==='PASS'?10:0,issues:[],reasoning_summary:'LLM judge disabled.'};
    }
    attempts.push(row);
    if(verification.status==='PASS' && row.judge.verdict==='PASS') return {status:'PASS',attempts};
    if(attempt===maxAttempts) return {status:'FAIL',attempts};
    if(!opts.reworkCommand) return {status:'REWORK_REQUIRED',attempts};
    const context=JSON.stringify({attempt,verification:row.verification,judge:row.judge});
    const command=opts.reworkCommand.replaceAll('{task}',task||'').replaceAll('{evidence}',context);
    const r=runShell(command,root);
    row.rework={command,running: true,status:r.status,stdout:(r.stdout||'').slice(-4000),stderr:(r.stderr||'').slice(-4000)};
    if(r.status!==0) return {status:'FAIL',attempts};
  }
  return {status:'FAIL',attempts};
}

async function main(){
  const positional=process.argv.slice(2).filter(a=>!a.startsWith('--')&&!a.includes('='));
  const root=path.resolve(positional[0]||process.cwd());
  const task=arg('--task');
  const result=await run(root,task,{judge:flag('--judge'),provider:arg('--provider'),model:arg('--model'),maxAttempts:arg('--max-attempts'),maxFiles:Number(arg('--max-files',12)),reworkCommand:arg('--rework-command')});
  if(flag('--json')) console.log(JSON.stringify(result,null,2)); else console.log(`Rework Loop: ${result.status} after ${result.attempts.length} attempt(s)`);
  process.exit(result.status==='PASS'?0:1);
}
if(require.main===module) main().catch(e=>{console.error(e.message);process.exit(1);});
module.exports={run};

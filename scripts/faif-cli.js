#!/usr/bin/env node
// Unified FAIF DX CLI. Thin dispatcher; execution remains in canonical scripts.
const {spawnSync}=require('child_process');const path=require('path');const ROOT=path.resolve(__dirname,'..');
const routes={doctor:'doctor.js',diagnostics:'diagnostics.js',trace:'unified-trace.js',replay:'replay.js',benchmark:'benchmark-matrix.js',report:'execution-report.js',bundle:'evidence-bundle.js',repro:'reproducibility.js',integrity:'runtime-integrity.js',export:'evidence-export.js',events:'event-schema.js',runtime:'runtime.js',context:'context-engine.js',"context-quality":'context-quality.js',"agent-readiness":'agent-readiness.js',agent:'agent-command.js'};
const [command,...args]=process.argv.slice(2);if(!routes[command]){console.error(`Usage: faif <${Object.keys(routes).join('|')}> [options]`);process.exit(1)}
const r=spawnSync(process.execPath,[path.join(__dirname,routes[command]),...args],{stdio:'inherit',cwd:process.cwd()});process.exit(r.status===null?1:r.status);

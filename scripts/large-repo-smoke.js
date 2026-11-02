#!/usr/bin/env node
const fs = require('fs'),
    os = require('os'),
    path = require('path'),
    { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-large-repo-'));
try {
    fs.writeFileSync(
        path.join(tmp, 'package.json'),
        JSON.stringify({
            name: 'large-fixture',
            dependencies: { react: '18.0.0', next: '14.0.0' },
        }),
    );
    for (let i = 0; i < 1000; i++) {
        const dir = path.join(tmp, 'src', `module-${String(i % 25).padStart(2, '0')}`);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, `file-${i}.js`), `export const value${i} = ${i};\n`);
    }
    const r = spawnSync(
        process.execPath,
        [path.join(ROOT, 'scripts', 'repo-intel.js'), tmp, '--json'],
        { cwd: ROOT, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 },
    );
    if (r.status !== 0) throw new Error(r.stderr || 'repo-intel failed');
    const data = JSON.parse(r.stdout);
    const count = Number(data.evidence?.filesScanned || 0);
    const result = {
        schemaVersion: 1,
        status: count >= 1000 ? 'PASS' : 'FAIL',
        filesObserved: count,
    };
    console.log(JSON.stringify(result, null, 2));
    process.exit(count >= 1000 ? 0 : 1);
} finally {
    fs.rmSync(tmp, { recursive: true, force: true });
}

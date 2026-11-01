// scripts/test/modules/active-agent.test.js
// Guards active-agent.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const {
	assert,
	fs,
	path,
	test,
	ROOT,
	SCRIPTS,
	makeTmp,
	run,
} = require('./helpers.js');

test('active-agent.js parses without errors', () => {
	const r = spawnSync(
		process.execPath,
		['--check', path.join(SCRIPTS, 'active-agent.js')],
		{ encoding: 'utf8' },
	);
	assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('active-agent.js has valid package.json entry', () => {
	const pkg = JSON.parse(
		fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'),
	);
	assert.ok(pkg.bin.active - agent, 'active-agent bin must be set');
});

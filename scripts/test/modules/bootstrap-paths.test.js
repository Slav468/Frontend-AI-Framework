// scripts/test/modules/bootstrap-paths.test.js
// Every `node …js` command in the generated bootstrap must point at a file of
// the installed runtime: <runtimeRoot>/scripts/<name>, written from the
// project root — the directory the host runs its commands from.
// Zero-dependency, built on Node's built-in `node:test`.

const { assert, test, SCRIPTS, fs, path } = require('./helpers.js');

const adapterRegistry = require(path.join(SCRIPTS, 'adapter-registry.js'));
const adapterRuntime = require(path.join(SCRIPTS, 'adapter-runtime.js'));

// `node <path>.js` inside the bootstrap text.
const COMMAND = /node\s+([\w./-]+\.js)/g;

for (const id of adapterRegistry.ADAPTER_IDS) {
  for (const lite of [false, true]) {
    test(`bootstrap paths: ${id}${lite ? ' (lite)' : ''} — every command sits under the runtime root`, () => {
      const runtimeRoot = adapterRegistry.ADAPTERS[id].runtimeRoot;
      const text = adapterRuntime.common(id, runtimeRoot, {}, lite);
      const paths = [...text.matchAll(COMMAND)].map((m) => m[1]);
      assert.ok(paths.length >= 5, `expected at least 5 commands, got ${paths.length}`);
      for (const p of paths) {
        assert.equal(p, `${runtimeRoot}/scripts/${path.posix.basename(p)}`);
        assert.ok(fs.existsSync(path.join(SCRIPTS, path.posix.basename(p))), p);
      }
      if (lite) return;
      assert.ok(paths.includes(`${runtimeRoot}/scripts/agent-executor.js`));
      assert.ok(paths.includes(`${runtimeRoot}/scripts/feedback-command.js`));
    });
  }
}

// A global install passes frameworkRoot: 'runtime' and the installer puts the
// scripts in <home>/runtime/scripts/ — the same shape the bootstrap must name.
for (const id of adapterRegistry.ADAPTER_IDS) {
  test(`bootstrap paths: ${id} (global) — commands resolve inside the home runtime`, () => {
    const text = adapterRuntime.common(id, 'runtime', {}, false);
    const paths = [...text.matchAll(COMMAND)].map((m) => m[1]);
    assert.ok(paths.length >= 5);
    for (const p of paths) {
      assert.equal(p, `runtime/scripts/${path.posix.basename(p)}`);
      assert.ok(fs.existsSync(path.join(SCRIPTS, path.posix.basename(p))), p);
    }
    assert.ok(paths.includes('runtime/scripts/feedback-command.js'));
  });
}

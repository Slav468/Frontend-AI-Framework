const fs = require('fs'),
    path = require('path');

// refscheck — verify that every include ref in triggers/*.yaml resolves
// against the layer directories (run alongside fmcheck/mdcheck/yamlcheck).
//
// Usage: node scripts/refscheck.js [targetDir] [layout]
//   targetDir — directory containing triggers/ (default: '.')
//   layout    — 'root' (framework repo, default) or 'cline' (installed
//               .cline copy where policies live under rules/policies and
//               commands under prompts/commands)

// Every section a trigger may reference, mapped to where it lives.
//
// `playbooks` was missing here while ten triggers referenced it. Unknown sections
// are skipped silently (see the `!sectionDirs[section]` guard below), so those 37
// references were never checked: all of them resolve today, but renaming one
// playbook would have failed silently. A layer listed in
// config/agent-installation-v1.json and referenced by a trigger belongs here.
const layouts = {
    root: {
        policies: ['policies'],
        rules: ['rules'],
        skills: ['skills'],
        standards: ['standards'],
        persona: ['personas'],
        personas: ['personas'],
        workflows: ['workflows'],
        playbooks: ['playbooks'],
        commands: ['commands'],
    },
    cline: {
        // Cline layout tolerates both the repo root layout (policies/, commands/)
        // and an installed copy (rules/policies, prompts/commands) — so
        // `validate:cline` passes whether run from the repo or against a copy.
        policies: ['rules/policies', 'policies'],
        rules: ['rules'],
        skills: ['skills'],
        standards: ['standards'],
        persona: ['personas'],
        personas: ['personas'],
        workflows: ['workflows'],
        playbooks: ['playbooks', 'rules/playbooks'],
        commands: ['prompts/commands', 'commands'],
    },
    cursor: {
        // Cursor layout: policies land under rules/policies and commands under
        // commands/ (adapter-registry `layers`), while the canonical repo dirs
        // stay as fallbacks — so `validate:cursor` passes whether run from the
        // repo or against an installed <project>/.cursor copy.
        policies: ['rules/policies', 'policies'],
        rules: ['rules'],
        skills: ['skills'],
        standards: ['standards'],
        persona: ['personas'],
        personas: ['personas'],
        workflows: ['workflows'],
        playbooks: ['playbooks'],
        commands: ['commands'],
    },
};

const target = process.argv[2] || '.';
const layoutName = process.argv[3] || 'root';
const sectionDirs = layouts[layoutName];
if (!sectionDirs) {
    console.log(`unknown layout: ${layoutName} (expected: ${Object.keys(layouts).join(', ')})`);
    process.exit(1);
}

function existsAny(ref, dirs) {
    const bases = ['', '.md', '.yaml'];
    for (const d of dirs)
        for (const ext of bases) {
            if (fs.existsSync(path.join(target, d, ref + ext))) return path.join(d, ref + ext);
        }
    return null;
}

let total = 0,
    unresolved = [];
// A section the layout does not know cannot be resolved, and used to be skipped
// without a word. `playbooks` sat in that state while ten triggers referenced
// it: 37 references, none of them verified, and renaming one playbook would
// have failed silently. Report it instead, so adding a layer that triggers can
// reference means adding it to `layouts` too.
const unknownSections = new Map();
for (const t of fs.readdirSync(path.join(target, 'triggers'))) {
    const y = fs.readFileSync(path.join(target, 'triggers', t), 'utf8');
    const inc = y.slice(y.indexOf('include:'));
    // parse section blocks
    let section = null;
    for (const line of inc.split(/\r?\n/)) {
        const sec = line.match(/^\s{2}(\w+):\s*$/);
        if (sec) {
            section = sec[1];
            continue;
        }
        const item = line.match(/^\s*-\s*(.+?)\s*$/);
        if (!item || !section) continue;
        if (!sectionDirs[section]) {
            if (!unknownSections.has(section))
                unknownSections.set(section, { triggers: [], refs: 0 });
            const entry = unknownSections.get(section);
            if (!entry.triggers.includes(t)) entry.triggers.push(t);
            entry.refs++;
            continue;
        }
        const ref = item[1].replace(/^["']|["']$/g, '');
        total++;
        if (section === 'rules' && ref.endsWith('/*')) {
            const dir = path.join(target, sectionDirs[section][0], ref.slice(0, -2));
            if (!fs.existsSync(dir))
                unresolved.push(`${t} [${section}] ${ref} (no such ${section} subdir)`);
            continue;
        }
        const hit = existsAny(ref, sectionDirs[section]);
        if (!hit) unresolved.push(`${t} [${section}] ${ref}`);
    }
}

// ---------------------------------------------------------------- personas
// Each persona (except README) must carry a frontmatter binding block:
//   name, description, skills[], adjacent[], rules[]  (+ optional behavior)
// skills/adjacent resolve like trigger includes; rules support `sub/*` globs.
function parseFrontmatter(text) {
    if (!text.startsWith('---')) return null;
    const end = text.indexOf('\n---', 3);
    if (end === -1) return null;
    const fm = { scalar: {}, lists: {} };
    let list = null;
    for (const line of text.slice(4, end).split(/\r?\n/)) {
        const li = line.match(/^\s{2}-\s*(.+?)\s*$/);
        if (li && list) {
            fm.lists[list].push(li[1]);
            continue;
        }
        const kv = line.match(/^(\w+):\s*(.*)$/);
        if (!kv) continue;
        if (kv[2] === '') {
            list = kv[1];
            fm.lists[list] = [];
        } else {
            fm.scalar[kv[1]] = kv[2];
            list = null;
        }
    }
    return fm;
}

let personaCount = 0;
const personaErrors = [];
const personaDir = path.join(target, 'personas');
if (fs.existsSync(personaDir)) {
    for (const f of fs.readdirSync(personaDir).filter((f) => f.endsWith('.md'))) {
        if (f === 'README.md') continue;
        personaCount++;
        const fm = parseFrontmatter(fs.readFileSync(path.join(personaDir, f), 'utf8'));
        const where = `personas/${f}`;
        if (!fm) {
            personaErrors.push(
                `${where}: missing frontmatter (name/description/skills/adjacent/rules)`,
            );
            continue;
        }
        if (!fm.scalar.name || !fm.scalar.description)
            personaErrors.push(`${where}: frontmatter requires non-empty name and description`);
        for (const key of ['skills', 'adjacent', 'rules']) {
            if (!Array.isArray(fm.lists[key]) || fm.lists[key].length === 0) {
                personaErrors.push(`${where}: frontmatter list '${key}' is empty or missing`);
                continue;
            }
            for (const ref of fm.lists[key]) {
                if (key === 'rules' && ref.endsWith('/*')) {
                    const dir = path.join(target, 'rules', ref.slice(0, -2));
                    if (!fs.existsSync(dir))
                        personaErrors.push(`${where} [rules] ${ref} (no such rules subdir)`);
                    continue;
                }
                const dirs = key === 'rules' ? sectionDirs.rules : sectionDirs.skills;
                const hit = existsAny(ref, dirs);
                if (!hit) personaErrors.push(`${where} [${key}] ${ref}`);
            }
        }
        // optional bindings: standards[] → standards/, behavior[] → workflows/.
        // Absence of the key is fine (persona "does not own" that layer);
        // an empty list, however, is always a mistake.
        for (const [key, dirs] of [
            ['standards', sectionDirs.standards],
            ['behavior', sectionDirs.workflows],
        ]) {
            if (!fm.lists[key]) continue;
            if (!Array.isArray(fm.lists[key]) || fm.lists[key].length === 0) {
                personaErrors.push(`${where} [${key}] empty list (omit the key entirely)`);
                continue;
            }
            for (const ref of fm.lists[key]) {
                const hit = existsAny(ref, dirs);
                if (!hit) personaErrors.push(`${where} [${key}] ${ref}`);
            }
        }
    }
}
total += personaCount;
unresolved.push(...personaErrors);

console.log('include refs checked:', total);
if (personaCount) console.log(`persona bindings checked: ${personaCount}`);
if (unknownSections.size > 0) {
    console.log(
        `UNKNOWN INCLUDE SECTION(S) (${unknownSections.size}) — these refs were NOT checked:`,
    );
    for (const [section, info] of [...unknownSections].sort()) {
        console.log(
            ` - ${section}: ${info.refs} ref(s) in ${info.triggers.length} trigger(s), no directory in the '${layoutName}' layout`,
        );
        console.log(`   add '${section}' to layouts.${layoutName} in scripts/refscheck.js`);
    }
}
if (unresolved.length === 0 && unknownSections.size === 0) {
    console.log('OK: all trigger includes and persona bindings resolve.');
} else {
    if (unresolved.length > 0) {
        console.log(`UNRESOLVED (${unresolved.length}):`);
        unresolved.forEach((x) => console.log(' - ' + x));
    }
}
process.exit(unresolved.length > 0 || unknownSections.size > 0 ? 1 : 0);

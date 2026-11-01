#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const SKILLS_ROOT = path.join(__dirname, '..', 'skills');
const TIERS_FILE = path.join(__dirname, 'tiers.json');

function parseFrontmatter(content) {
	const lines = content.split('\n');
	let inFrontmatter = false;
	let fm = {};
	let bodyStart = 0;
	for (let i = 0; i < lines.length; i++) {
		const line = lines[i].trim();
		if (i === 0 && line === '---') {
			inFrontmatter = true;
			continue;
		}
		if (inFrontmatter) {
			if (line === '---') {
				bodyStart = i + 1;
				break;
			}
			const m = line.match(/^(\\w+):\s*(.*)$/);
			if (m) {
				let val = m[2]
					.trim()
					.replace(/^[\"'"'"' ]/g, '')
					.replace(/['"'"' ]$/g, '');
				if (val.startsWith('[') && val.endsWith(']')) {
					val = val
						.slice(1, -1)
						.split(',')
						.map((s) =>
							s
								.trim()
								.replace(/^[\"'"'"' ]/g, '')
								.replace(/['"'"' ]$/g, ''),
						)
						.filter(Boolean);
				}
				fm[m[1]] = val;
			}
		}
	}
	return { frontmatter: fm, body: lines.slice(bodyStart).join('\n') };
}

function stringifyFrontmatter(fm) {
	const lines = ['---'];
	for (const [k, v] of Object.entries(fm)) {
		if (Array.isArray(v))
			lines.push(k + ': [' + v.map((x) => '"' + x + '"').join(', ') + ']');
		else if (typeof v === 'string') lines.push(k + ': "' + v + '"');
		else lines.push(k + ': ' + v);
	}
	lines.push('---');
	return lines.join('\n');
}

function loadTiers() {
	return JSON.parse(fs.readFileSync(TIERS_FILE, 'utf8'));
}
function getSkillPath(ref) {
	return path.join(SKILLS_ROOT, ref + '.md');
}

function applyTiers(dryRun) {
	const tiers = loadTiers();
	const core = tiers.core;
	const extended = tiers.extended;
	const packs = {};
	for (const [pn, skills] of Object.entries(tiers.pack))
		for (const s of skills) packs[s] = pn;

	console.log(
		'Loaded ' +
			tiers.core.length +
			' core, ' +
			tiers.extended.length +
			' extended, ' +
			Object.keys(tiers.pack).length +
			' packs',
	);
	console.log(dryRun ? '\n--- DRY RUN ---' : '\n--- APPLYING ---');

	let updated = 0;
	for (const ref of [...core, ...extended]) {
		const p = path.join(SKILLS_ROOT, ref + '.md');
		if (!fs.existsSync(p)) {
			console.warn('Missing: ' + ref);
			continue;
		}
		const { frontmatter: fm, body } = parseFrontmatter(
			fs.readFileSync(p, 'utf8'),
		);
		const nf = { ...fm };
		let ch = false;
		const tier = core.includes(ref) ? 'core' : 'extended';
		if (nf.tier !== tier) {
			nf.tier = tier;
			ch = true;
		}
		if (packs[ref]) {
			if (nf.pack !== packs[ref]) {
				nf.pack = packs[ref];
				ch = true;
			}
		} else if (nf.pack) {
			delete nf.pack;
			ch = true;
		}
		if (ch) {
			const nc = stringifyFrontmatter(nf) + '\n' + body;
			if (!dryRun) fs.writeFileSync(p, nc);
			console.log(
				(dryRun ? '[DRY] ' : '') +
					ref +
					': tier=' +
					tier +
					(packs[ref] ? ', pack=' + packs[ref] : ''),
			);
			updated++;
		}
	}
	console.log(
		'\n' + (dryRun ? 'DRY RUN' : 'DONE') + ': ' + updated + ' updated',
	);
}

const dryRun = process.argv.includes('--dry-run');
applyTiers(dryRun);

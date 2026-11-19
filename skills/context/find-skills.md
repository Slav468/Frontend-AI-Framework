---
name: Find Skills
description: Locate an existing skill for a task before building anything new — search the FAIF catalog first, then community catalogs with a license check. Use at task start when the needed capability may already exist.
tier: extended
tags:
  - search
  - discovery
  - skills
category: context
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/markdown.yml]
globs:
  - '**/*.{md,txt}'
alwaysApply: false
anti-patterns:
  - 'Do NOT guess skill names — search the catalog; a wrong guess silently
     loads the wrong context.'
  - 'Do NOT install a community skill without checking its license — no
     license means no right to reuse the content.'
examples:
  - label: 'Add authentication to a React app'
    input: 'Need authentication for a React app'
    output: 'Catalog search finds an auth skill; the install command and the
      trigger that will load it are shown together'
---

# Find Skills

## Purpose

Before writing a custom solution, establish whether a suitable skill already
exists — in this repository's catalog first, then in curated community
catalogs — and how to install or route to it.

## When To Use

- Task start, when the needed capability might already be covered
- The agent could not accomplish something and a missing skill is suspected
- Before building a new skill (reuse beats duplication)

## Method

1. **Search the FAIF catalog first.** `skills/README.md` is the index;
   `node scripts/route-task.js "<task>"` shows which trigger and skills the
   router would load — if the answer is `default`, the capability is likely
   missing.
2. **Then search community catalogs.** Several public skill catalogs exist;
   before installing, verify the source repository grants a license — no
   license means the content may not be reused.
3. **Show the install path together with the load path.** An installed skill
   is useful only if a trigger or command actually loads it; state both.
4. **Verify after install.** Run the skill once on a sample task and confirm
   it loads (the router or agent log shows it) before declaring success.

## Checkpoints

- [ ] FAIF catalog searched before external catalogs
- [ ] License of any external skill verified before install
- [ ] Install command and the trigger/command that will load it both stated
- [ ] Skill verified to load and run on a sample task

## Done-when

- The task uses an existing skill — or the decision to build custom is
  recorded with the reason
- No custom solution duplicated an existing skill

## See also

- `skills/automation/skill-creator.md` — when nothing fits, create properly
- `skills/CONTRACT.md` — the shape every skill must follow

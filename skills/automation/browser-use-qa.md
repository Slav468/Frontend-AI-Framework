---
name: Browser Use QA
description: QA-test a website or web app and return a 1–5 quality score with evidence. Drives a real browser to test user flows, local dev servers, and production sites.
tier: extended
source: browser-use/browser-use
license: unknown - verify
modified: 2026-10-31
tags:
    - qa
    - testing
    - browser
    - browser-use
    - e2e
    - quality
category: automation
allowed-tools: [browser-use, cline]
composes: [rules/*/testing.yml]
requires: [rules/*/general.yml]
globs:
    - '**/*.{ts,tsx,test.ts,test.tsx,e2e.ts,e2e.tsx}'
alwaysApply: false
anti-patterns:
    - 'Do NOT QA without a reachable target — confirm the URL or local server responds first.'
    - 'Do NOT return a verdict without evidence — every score must be backed by observed behavior.'
    - 'Do NOT leave tunnels, cloud browsers, or local browsers running after QA is complete.'
examples:
    - label: 'QA a checkout flow'
      input: 'https://example-store.com — test the checkout flow'
      output: 'Score: 4/5 — checkout works, minor issue with mobile keyboard on payment step'
---

# Browser Use QA

## Purpose

Drive a real browser to test a website or web application, judge how well it performs the requested task, and return a quality score from 1 (broken) to 5 (excellent) with
evidence. The deliverable is a verdict, not a screenshot dump.

## When To Use

- User wants to test, QA, evaluate, score, or "check how good" a site, page, flow, or app
- Testing a local dev server (e.g. `localhost:5173`, `:3000`)
- Testing a production URL
- Verifying a specific user flow (signup, checkout, search + filters)

## Inputs

- **Target** — a URL (`https://…`) or a local dev server (`localhost:5173`, `:3000`, "the app on 5173"). Required — ask for it before doing anything else if absent.
- **What to test** (optional) — a flow or focus ("the signup", "search + filters"). If omitted, test the most obvious happy path and say so in the report.

## Method

1. **Confirm the target is reachable** — `curl` the URL or check the local server responds.
2. **Identify what the app is** — title, README, purpose — so you can frame a sensible test task.
3. **Run the QA test** — drive the browser through the target flow using browser-harness or Browser Use CLI.
4. **Tear down** everything you started — kill tunnels, stop cloud browsers, close local browsers.
5. **Return the verdict** — lead with `Score: N/5`, then task, result, what worked, issues (tagged), edge cases, and evidence.

## Scoring Rubric

- **5** — Flawless: works perfectly, no issues
- **4** — Excellent: minor issues, core flow works
- **3** — Good: noticeable issues but usable
- **2** — Poor: major issues, core flow broken
- **1** — Broken: does not work at all

## Checkpoints

- Target confirmed reachable before testing
- Test scoped to the user's requested flow (or happy path if unspecified)
- Evidence collected for every claim (screenshots, console output, observed behavior)
- All started resources cleaned up (tunnels, browsers, daemons)
- Verdict includes score, result, what worked, issues, edge cases, evidence

## Done-when

- Score from 1–5 delivered with supporting evidence
- All issues tagged with severity and location
- No orphaned browsers, tunnels, or cloud sessions left running

## See also

- `skills/automation/agent-browser.md` — General browser automation
- `skills/automation/remote-browser.md` — Remote cloud browser control
- `skills/testing/e2e-playwright.md` — Playwright E2E testing
- `skills/testing/test-strategy.md` — Overall test strategy

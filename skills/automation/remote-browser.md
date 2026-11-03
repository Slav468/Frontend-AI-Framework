---
name: Remote Browser
description: Controls an isolated Browser Use Cloud browser from a sandboxed machine. Use when local Chrome is unavailable and an isolated browser is needed for
automation, scraping, or testing.
tier: extended
source: browser-use/browser-use
license: unknown - verify
modified: 2026-10-31
tags:
  - browser
  - browser-use
  - remote
  - cloud
  - automation
category: automation
allowed-tools: [browser-use, cline]
composes: [rules/*/api.yml]
requires: [rules/*/general.yml]
globs:
  - '**/*.{ts,tsx,js,py}'
alwaysApply: false
anti-patterns:
  - 'Do NOT leave a remote browser running after work is complete — stop it by name.'
  - 'Do NOT use removed commands (`open`, `state`, `click`, `input`, `tab`, `cloud connect`, `--connect`).'
  - 'Do NOT reuse the same daemon name for parallel tasks — use a unique name per task.'
examples:
  - label: 'Start isolated browser and navigate'
    input: 'Need a remote browser to test https://example.com'
    output: 'Remote daemon started, page loaded, info captured, daemon stopped'
---

# Remote Browser

## Purpose

Control an isolated Browser Use Cloud browser from a sandboxed machine that lacks a usable local Chrome. Enables browser automation, scraping, and testing in environments
where local Chrome is not available.

## When To Use

- Agent runs on a machine without usable local Chrome
- Isolated browser needed for automation or testing
- Cloud browser required for remote execution

## Method

1. **Check the CLI** — `browser-use --doctor` and `browser-use skill show` to verify setup.
2. **Authenticate once** — `browser-use auth login`.
3. **Start an isolated browser** — `start_remote_daemon("<name>")` with a short unique name.
4. **Use the same name** for every command in this browser session (`BU_NAME=<name>`).
5. **Inspect and interact** — use helpers: `new_tab(url)`, `goto_url(url)`, `wait_for_load()`, `page_info()`, `js(code)`, `fill_input(selector, text)`, `click_at_xy(x,
   y)`, `capture_screenshot()`, etc.

6. **Stop the browser** when done — `stop_remote_daemon("<name>")`.

## Checkpoints

- CLI verified working (`browser-use --doctor`)
- Authentication completed (`browser-use auth login`)
- Unique daemon name used per task (no name reuse for parallel tasks)
- All actions verified with `page_info()` or screenshots
- Remote daemon stopped after work is complete

## Done-when

- Remote browser started and used successfully
- All required interactions completed
- Remote daemon stopped (no orphaned cloud browsers)

## See also

- `skills/automation/agent-browser.md` — General browser automation
- `skills/automation/browser-use-qa.md` — QA testing with browser-use
- `skills/testing/e2e-playwright.md` — Playwright E2E testing

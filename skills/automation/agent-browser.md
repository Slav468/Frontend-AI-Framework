---
name: agent-browser
description: Browser automation using agents — deterministic browser control for repetitive tasks, data extraction, and workflow execution.
tier: extended
source: browser-use/browser-use
license: unknown - verify
modified: 2026-10-31
tags:
    - automation
    - browser
    - agent
    - testing
category: automation
allowed-tools: [browser-use, cline]
composes: [rules/*/testing.yml]
requires: [rules/*/general.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,css,scss}'
alwaysApply: false
anti-patterns:
    - 'Do NOT run browser actions without an AbortController to ensure clean teardown.'
    - 'Do NOT mix imperative and declarative browser control in the same scope.'
    - 'Do NOT ignore wait conditions — actions must be verifiable before proceeding.'
examples:
    - label: 'Load a page and take a screenshot'
      input: 'about:blank'
      output: 'await page.goto("about:blank"); await page.screenshot({ path: "screenshot.png" })'
---

# Agent Browser

## Purpose

Browser automation using agents — deterministic browser control for repetitive tasks, data extraction, and workflow execution. Ensures reliable, repeatable browser
interactions with proper error handling and resource cleanup.

## When To Use

- When automating repetitive browser tasks
- For data extraction from websites
- For workflow execution that requires deterministic browser control
- When testing scenarios require browser interaction

## Method

1. Initialize the browser automation agent with the desired configuration
2. Define the task scope and target URLs/elements
3. Execute the browser automation script with proper error handling and timeouts
4. Validate the results and handle any errors
5. Clean up browser resources and reset state after execution

## Checkpoints

- Browser agent successfully completed the assigned task
- No critical errors during browser execution
- Data extraction resulted in accurate, complete records
- Workflow execution followed the defined path without unintended interactions
- Resources were properly cleaned up after execution
- Performance was within acceptable limits (no memory leaks, reasonable execution time)
- Agent behavior is deterministic and reproducible across runs

## Done-when

- Browser automation task completes successfully
- All browser resources are released (no orphaned processes)
- Extracted data is validated against expected formats
- Error handling and timeouts are in place
- No `any` types in TypeScript examples

## See also

- skills/automation/browser-use-qa.md — QA testing with browser-use
- skills/automation/remote-browser.md — Remote cloud browser control
- skills/testing/e2e-playwright.md — Playwright E2E testing

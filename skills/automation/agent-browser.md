---
name: agent-browser
description: Browser automation using agents — deterministic browser control for repetitive tasks, data extraction, and workflow execution.
tier: extended
tags:
- automation
- browser
- agent
- testing
categories: [automation, frontend, testing]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
- "**/*.{ts,tsx,jsx,js,css,scss}"
alwaysApply: false
anti-patterns:
- "Do NOT run browser actions without an AbortController to ensure clean teardown."
- "Do NOT mix imperative and declarative browser control in the same scope."
- "Do NOT ignore wait conditions — actions must be verifiable before proceeding."
examples:
- label: "Load a page and take a screenshot"
  input: "about:blank"
  output: "await page.goto(\"about:blank\"); await page.screenshot({ path: "screenshot.png" })"

# agent-browser

Для запуска браузерных действий используйте headless-режим с детерминистичными действиями. Каждый шаг должен быть обернут в обработку ошибок и иметь проверяемый результат.
Сочетайте с для обработки ошибок и передачи управления между агентами.
---
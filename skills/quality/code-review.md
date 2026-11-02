---
name: Code Review
description: Reviews code changes for quality, readability, maintainability, and adherence to team conventions. Checks for best practices, potential bugs, and suggests improvements before merge.
tier: core
tags:
    - code-quality
    - review
    - best-practices
category: quality
allowed-tools: [browser-use, cline]
---

# Code Review

Reviews code changes for quality, readability, maintainability, and adherence to team conventions.
Checks for best practices, potential bugs, and suggests improvements before merge.

## When To Use

- When submitting a pull request for team review
- When evaluating a teammate's code changes
- When onboarding a new team member to code quality standards

## Checkpoints

- [ ] Diff is reviewed end-to-end, not just changed lines
- [ ] Coding conventions and style guide are followed
- [ ] Types are correct and complete (no new `any` types)
- [ ] Error handling covers edge cases
- [ ] Performance implications are considered
- [ ] No secrets, tokens, or credentials in code
- [ ] Documentation is updated for API/public surface changes

## Procedure

1. Read the entire diff of the pull request
2. Check for adherence to team coding conventions
3. Look for potential bugs, edge cases, or security issues
4. Verify that types are correct and complete
5. Check for proper error handling and edge case coverage
6. Ensure comments and documentation are updated
7. Add constructive feedback and suggestions

## Done-when

- [ ] All code follows team's coding conventions and style guide
- [ ] Types are correct and complete (no new `any` types)
- [ ] Error handling is thorough and covers edge cases
- [ ] Performance impact is considered (no obvious regressions)
- [ ] Accessibility basics are verified if UI changes are involved
- [ ] Tests are updated or added if logic changes
- [ ] Documentation is updated if API or public surface changes
- [ ] No secret keys, tokens, or passwords are hardcoded

## Guardrails

- Do NOT approve a PR with unresolved nitpicks or minor issues
- DO raise concerns about security-sensitive changes even if they seem minor
- DO request changes if the implementation doesn't match the design specs
- DO NOT request changes on style issues that can be auto-fixed by linters
- DO add specific, actionable feedback rather than vague comments
- DO NOT skip the review process — even urgent PRs deserve basic quality checks
- DO maintain a respectful and constructive tone in all feedback

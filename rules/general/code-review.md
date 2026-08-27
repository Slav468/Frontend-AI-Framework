# Code Review Rules

Standards to apply when reviewing code — your own or someone else's.

## What to Check

- Correctness first: does it do what it claims, including edge cases?
- Security: input validation, auth checks, no secrets in code.
- Readability: would a new team member understand this without explanation?
- Consistency: does it follow the patterns already established in this codebase?

## How to Give Feedback

- Distinguish must-fix issues from nice-to-have suggestions explicitly.
- Explain the reasoning behind a requested change, not just the change itself.
- Praise good patterns, not just flag problems.

## Scope

- Don't request unrelated changes in a review — file a follow-up instead.
- Flag missing tests for new logic as a blocking comment.

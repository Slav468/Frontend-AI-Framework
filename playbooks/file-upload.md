---
name: File Upload
type: playbook
version: 0.7.0
---

# File Upload

## Purpose

Client upload with progress, validation and error recovery.

## Scenario specifics

- Flow: pick/drop → validate (size/type) → upload (XHR/`fetch` with progress, or presigned direct) → done.
- States: idle, uploading (percent), paused/resumed if supported, done, error (retry), cancelled.
- Concurrency/queue for multiple files; limits enforced server-side too.
- Accessibility: keyboard for drag-drop alternative; status announcements.

## Common pitfalls

- Uploading to the same server without size limits; progress bars from estimates instead of events.

## Process

Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/feature-development.md` for the step-level process. Apply the scenario specifics above at each step.

## Done-when

- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.

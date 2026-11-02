---
name: File Upload
description: Implement uploads with progress, cancellation, retry and validation — big files, multiple files and failures are designed, not accidental.
tier: extended
tags:
    - api
category: api
allowed-tools: [browser-use, cline]
composes: [rules/*/api.yml]
requires: [rules/*/security.yml]
anti-patterns:
    - Do NOT upload without client-side validation — always check MIME type, extension and size before sending to server
    - Do NOT show no feedback during upload — progress indicators are mandatory for UX
    - Do NOT allow unlimited concurrency — cap parallel uploads to 2–3 to avoid server overload
    - Do NOT cancel uploads without cleanup — always abort the request and notify the server via TTL
    - Do NOT skip server-side re-validation — client checks are UX, the server is authoritative
---

# File Upload

Move files to the server with a UX that survives slow networks: visible
progress, cancelable, resumable-or-retryable, and validated on both ends.

## When To Use

- Avatars, attachments, imports or media uploads are added to a feature.
- Current uploads hang silently, can't be canceled, or fail without recourse.

## Method

1. **Choose the transport deliberately**: multipart POST for small files,
   pre-signed URLs / chunked upload for large ones (bypasses server memory
   limits, enables resume). The size threshold is a backend decision — ask,
   don't guess.
2. **Validate before bytes move**: MIME type + extension + size on the client
   for fast feedback; the server re-validates everything (client checks are
   UX, not security). Show the accepted types/sizes before the user picks.
3. **Progress and cancellation are mandatory**: `XMLHttpRequest.upload.onprogress`
   or `fetch` + `ReadableStream` for progress; `AbortController`
   (`snippets/api/abort-controller.ts`) wired to an explicit Cancel button.
   Closing the page mid-upload must not corrupt state (cleanup + server TTL).
4. **Failures are recoverable**: network drop during upload → retry with
   backoff (idempotency key for POST), partial/chunked → resume. An upload
   that dies at 90% with no retry is the bug this skill prevents.
5. **UI states per file**: queued, uploading (progress), processing (if
   server-side work), done (link/thumbnail), failed (reason + retry). Multi-file
   uploads are a list with independent states — one global spinner is not a
   state design.
6. **The queue is app-wide, not per-page**: uploads live in a global store /
   query-layer queue so route navigation doesn't unmount them — a queue held
   in page state cancels bytes mid-flight and strands partial server objects.
   Cap concurrency (2–3 parallel); abandoned/canceled files are explicitly
   aborted and cleaned, not left orphaned.

## Checkpoints

- Client validation matches server rules; server is authoritative.
- Progress visible, cancel works, retry exists; uploads never block the UI.
- Server response (URL, id) is typed and validated like any other contract.
- Navigating away mid-upload doesn't kill it; concurrency capped; aborts
  reach the server, not just the spinner.

## Done-when

- A large file and a deliberately failed upload are exercised: progress
  shown, cancel stops it, retry recovers, and the success state is verified.

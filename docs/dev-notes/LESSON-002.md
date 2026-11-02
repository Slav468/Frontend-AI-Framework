---
id: LESSON-002
type: lesson
scope: framework-dev
priority: medium
confidence: high
status: active
tags:
    - lesson
    - dev-notes
    - tooling
---

# Test the tool, not a proxy signal for it

The GitHub MCP server was available, authenticated as `[authenticated user]`, and worked the
whole time. It was reported as unavailable after two other checks came back
negative: `gh --version` said command not found, and an unauthenticated request
to `api.github.com` returned HTTP 404.

The 404 was correct — the repository is private, and an anonymous request
cannot see it. It said nothing about the MCP server, which carries a token.
From that, the conclusion drawn was "no GitHub access available", which cost an
installation, a login, and a discussion about generating tokens, all to reach a
capability that was one tool call away.

## What this implies

A proxy signal answers a narrower question than the one being asked: `gh` being
absent is not the same as GitHub being unreachable, and an anonymous 404 is not
the same as an authenticated failure. Before concluding that a capability is
missing, call the capability.

The same call settles scope questions too. `merge_pull_request` through the MCP
was refused with `403 … without 'workflow' scope`, while `gh` — whose token does
carry that scope — merged the same pull request. One tool was not wrong, it was
narrower than the other.

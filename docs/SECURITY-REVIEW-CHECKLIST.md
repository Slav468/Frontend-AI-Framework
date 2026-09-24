# Human Security Review Checklist

This checklist is intentionally human-owned. Passing automated FAIF audits does not satisfy it.

## Host command boundary

- [ ] Verify the configured agent command is trusted and expected.
- [ ] Verify no shell interpreter is introduced by the host wrapper.
- [ ] Verify `{task}`, `{project}`, and `{handoff}` cannot escape the intended argument boundary.
- [ ] Verify the host agent cannot write outside the intended project/workspace.

## Filesystem and repository

- [ ] Review path handling for traversal and symlink edge cases.
- [ ] Test against a repository containing hostile filenames and unexpected executable files.
- [ ] Confirm secrets are excluded from evidence exports and logs.
- [ ] Confirm runtime lock/state files have appropriate filesystem permissions.

## Agent isolation

- [ ] Verify the selected agent identity, version, and command are captured in evidence.
- [ ] Verify fallback never silently changes the host execution boundary.
- [ ] Verify an unavailable or unhealthy agent cannot be fabricated into a PASS.

## Deployment

- [ ] Review environment variables and CI secrets.
- [ ] Review container/VM/user permissions used for agent execution.
- [ ] Review network egress policy for the coding agent.
- [ ] Confirm production deployment uses the same command-safety assumptions tested locally.

## Sign-off

Reviewer: ____________________

Date: ____________________

Result: PASS / FAIL / FOLLOW-UP REQUIRED

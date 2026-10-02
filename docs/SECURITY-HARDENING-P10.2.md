# Security Hardening P10.2

## Scope

P10.2 hardens command execution at the FAIF host boundary. The goal is to avoid invoking a platform shell for normal agent, rework, and benchmark commands.

## Secure execution contract

`scripts/secure-command.js` tokenizes a command into an executable plus arguments and rejects shell operators outside quoted arguments. Execution then uses Node
`spawnSync(file, args)` with `shell` disabled.

Rejected operators include command chaining, pipelines, redirection, command substitution, and shell grouping when they occur outside quoted arguments.

Quoted arguments remain valid. This is important for agent CLIs that receive prompts or JavaScript expressions containing characters such as `&&` or parentheses.

## Boundaries hardened

- host agent adapter
- runtime implementation commands
- runtime rework commands
- rework loop
- benchmark command execution
- benchmark matrix execution

## Security semantics

- FAIF does not silently fall back to shell execution.
- Invalid command syntax fails closed with `UNSAFE_COMMAND_SYNTAX`.
- The host still owns the actual agent executable and arguments.
- No network access is required by the security hardening.
- The security audit remains static and read-only.

## Verification

The P10.2 gate requires:

1. security audit returns no `ERROR` findings;
2. regression tests cover shell-operator rejection;
3. quoted arguments remain executable;
4. the existing integration and validator suites remain green.

## Remaining security work

This is command-execution hardening, not a complete security certification. A human review is still required for deployment-specific permissions, filesystem isolation,
secret handling, network policy, and the selected external coding agent.

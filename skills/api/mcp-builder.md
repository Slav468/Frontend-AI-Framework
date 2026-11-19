---
name: MCP Builder
description: Build Model Context Protocol servers and clients — tool definitions with JSON-Schema parameters, transports (stdio/SSE/WebSocket), JSON-RPC 2.0 error handling and lifecycle. Use when an agent host needs standardized access to your tools.
tier: extended
tags:
  - mcp
  - ai-agents
  - backend
  - protocol
category: api
allowed-tools: [browser-use, cline]
composes: [rules/*/api.yml]
requires: [rules/*/general.yml]
anti-patterns:
  - 'Do NOT expose raw database or filesystem access as a tool — wrap it in
     business logic with validation and least-privilege scopes.'
  - 'Do NOT ship a tool without a precise description — for the agent the
     description is the documentation; vague tools get called wrongly.'
  - 'Do NOT validate input by trusting the caller — agents send malformed
     arguments like any other client.'
---

# MCP Builder

## Purpose

Stand up a Model Context Protocol integration: a server exposing tools,
prompts and resources, or a client consuming one, with correct JSON-RPC 2.0
framing, lifecycle and error semantics.

## When To Use

- An agent host needs standardized access to your domain tools
- Two AI systems must exchange protocol-defined tool calls
- A reusable MCP server/client is part of the product surface
- An existing integration must add tools, resources or prompts correctly

## Method

1. **Model tools as typed contracts.** Each tool: name, description written
   for the calling agent, and JSON-Schema parameters (`type: 'object'`,
   `properties`, `required`). The schema is the validation — enforce it on
   entry.
2. **Keep capabilities explicit.** Declare what the server supports
   (roots, sampling, logging) in the initialize handshake instead of
   implying it; the client picks transports (stdio for local, SSE or
   WebSocket for remote) with timeouts and retry bounds configured.
3. **Map errors to JSON-RPC 2.0 codes.** Parse −32700, invalid request
   −32600, unknown method −32601, invalid params −32602, internal −32603;
   reserve server-specific ranges for domain errors and return actionable
   messages, not stack traces.
4. **Manage the lifecycle as states.** initializing → running → stopped,
   with error as a first-class state: a dropped connection must be
   reconnectable, and a failed tool call must leave the server serving.
5. **Test against two clients.** One reference client plus one alternative
   transport; a server that only works with the client it was developed
   against is not done.

## Checkpoints

- [ ] Tool descriptions describe when and how to call, not just what it is
- [ ] Every tool validates arguments against its schema before executing
- [ ] Error responses are JSON-RPC 2.0 conformant with useful messages
- [ ] Reconnect and timeout behaviour defined per transport
- [ ] Verified with at least two client implementations

## Done-when

- Server starts, serves tool calls and stops cleanly across transports
- Tool responses are schema-valid and error paths return correct codes
- Connection latency and tool response time meet the stated budgets
- Security review passed: no unscoped access behind a tool

## See also

- `skills/api/create-api-service.md` — typed service layer under the tools
- Model Context Protocol specification — protocol reference

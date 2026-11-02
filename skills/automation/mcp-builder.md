---
name: mcp-builder
description: Model Context Protocol builder — create MCP servers that expose tools, resources, and prompts to AI agents. Define schemas, implement handlers, and publish for agent consumption.
tier: extended
source: unknown
license: unknown - verify
modified: 2026-10-31
tags: [mcp, model-context-protocol, ai, agents, tools, resources, prompts, integration]
categories: [automation, agent-work, backend]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,json,md}'
alwaysApply: false
anti-patterns:
    - 'Do NOT expose raw database access — wrap with business logic and validation.'
    - 'Do NOT skip input validation — agents can send malformed requests.'
    - "Do NOT omit tool descriptions — they're the agent's documentation."
examples:
    - label: 'Build MCP server for internal API'
      input: 'REST API with users, orders, products endpoints'
      output: 'MCP server with tools: get_user, create_order, list_products, each with JSON Schema validation'
---

# MCP Builder (Model Context Protocol)

## Purpose

Build Model Context Protocol (MCP) servers that expose tools, resources, and prompts to AI agents.
Enable agents to interact with your systems, data, and services through a standardized, secure interface.

## When To Use

- Exposing internal APIs to AI agents
- Building agent-accessible tooling
- Creating reusable capability packages
- Integrating with Claude, Cursor, or other MCP clients

## MCP Concepts

### Tools (Actions)

- Functions the agent can invoke
- Input: JSON Schema
- Output: Structured result
- Example: `create_user`, `query_database`, `send_email`

### Resources (Data)

- Read-only data sources
- Identified by URI
- Can be paginated, filtered
- Example: `file:///docs/guide.md`, `db://users?limit=10`

### Prompts (Templates)

- Reusable prompt templates
- Parameterized for different contexts
- Example: `code-review`, `bug-report`, `pr-description`

## Building an MCP Server (TypeScript)

### Basic Structure

```typescript
// mcp-server/src/index.ts
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

const server = new Server(
    { name: 'my-mcp-server', version: '1.0.0' },
    { capabilities: { tools: {}, resources: {}, prompts: {} } },
);

// Tool definitions
server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: [
        {
            name: 'get_user',
            description: 'Retrieve user by ID',
            inputSchema: {
                type: 'object',
                properties: { userId: { type: 'string', format: 'uuid' } },
                required: ['userId'],
            },
        },
        {
            name: 'create_order',
            description: 'Create a new order',
            inputSchema: {
                type: 'object',
                properties: {
                    userId: { type: 'string' },
                    items: {
                        type: 'array',
                        items: {
                            type: 'object',
                            properties: {
                                productId: { type: 'string' },
                                qty: { type: 'number' },
                            },
                        },
                    },
                },
                required: ['userId', 'items'],
            },
        },
    ],
}));

// Tool handlers
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    switch (request.params.name) {
        case 'get_user':
            return await handleGetUser(request.params.arguments);
        case 'create_order':
            return await handleCreateOrder(request.params.arguments);
        default:
            throw new Error(`Unknown tool: ${request.params.name}`);
    }
});

async function handleGetUser(args: { userId: string }) {
    const user = await internalApi.getUser(args.userId);
    return { content: [{ type: 'text', text: JSON.stringify(user, null, 2) }] };
}

const transport = new StdioServerTransport();
await server.connect(transport);
```

## Security Best Practices

- Validate all inputs — Use Zod/Joi for schema validation
- Principle of least privilege — Tools do one thing, scoped permissions
- Authentication — Bearer tokens, API keys, OAuth
- Rate limiting — Prevent abuse
- Audit logging — Track all tool invocations
- No raw SQL/DB access — Always through business logic layer

## Testing

```bash
# Test with MCP Inspector
npx @modelcontextprotocol/inspector node dist/index.js
```

## Anti-patterns

- Do NOT expose raw database access — wrap with business logic and validation
- Do NOT skip input validation — agents can send malformed requests
- Do NOT omit tool descriptions — they're the agent's documentation
- Do NOT create tools with side effects without confirmation prompts
- Do NOT version MCP servers loosely — pin in agent config

## Checkpoints

- [ ] MCP server starts without errors in stdio transport
- [ ] Tool input schemas validate incoming agent requests
- [ ] Resource URIs are consistent and documented
- [ ] Prompt templates are parameterized and testable
- [ ] No raw database or filesystem access exposed without business-logic wrapper
- [ ] Input validation (Zod/Joi) rejects malformed requests

## Done-when

- Server responds to MCP Inspector with available tools/resources/prompts
- All tools are callable with valid and invalid inputs (graceful rejection)
- Security best practices are applied (auth, rate limiting, audit logging)
- No secrets or credentials are hardcoded in the server

## Combines With

- `api/create-api-service` for building the underlying API
- `automation/agent-browser` for agents that use MCP tools
- `security/oauth-oidc` for authentication
- `api/rate-limiting` for tool rate limiting

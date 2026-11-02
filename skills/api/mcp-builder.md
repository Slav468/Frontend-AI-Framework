---
name: MCP Builder
description: Builds Model Context Protocol (MCP) servers and clients. Defines context, prompts, and tool integration for AI agent communication and system integration.
tier: core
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
    - 'Do NOT expose raw database access — wrap with business logic and validation.'
    - 'Do NOT skip input validation — agents can send malformed requests.'
    - 'Do NOT omit tool descriptions — they are the agent documentation.'
---

# MCP Builder

## When To Use

- When you need to enable AI agent communication using the Model Context Protocol
- When building backend services that require standardized agent-to-agent messaging
- When you want to create reusable MCP servers or clients for your application
- When integrating Anthropic Claude, OpenAI, or other AI models that support MCP
- When you need protocol-defined tool usage between different AI systems

## Method

### MCP Server Configuration

```typescript
interface MCPServerConfig {
    name: string;
    version: string;
    description: string;
    capabilities: {
        roots?: boolean;
        sampling?: boolean;
        logging?: boolean;
    };
    transport: 'stdio' | 'sse' | 'websocket';
    port?: number;
    host?: string;
}
```

### MCP Client Configuration

```typescript
interface MCPClientConfig {
    serverName: string;
    serverUrl: string;
    authentication?: {
        type: 'none' | 'api_key' | 'personal_access_token';
        token?: string;
    };
    defaultTimeout: number;
    maxRetries: number;
}
```

### Tool Definitions

```typescript
interface MCPTool {
    name: string;
    description: string;
    parameters: {
        type: 'object';
        properties: Record<string, unknown>;
        required?: string[];
    };
}
```

### Example Tool Definition

```json
{
    "name": "get_weather",
    "description": "Get weather information for a location",
    "parameters": {
        "type": "object",
        "properties": {
            "location": {
                "type": "string",
                "description": "City and country code"
            },
            "units": {
                "type": "string",
                "enum": ["celsius", "fahrenheit"]
            }
        },
        "required": ["location"]
    }
}
```

### Server Lifecycle States

```typescript
enum MCPServerState {
    Initializing = 'initializing',
    Running = 'running',
    Stopped = 'stopped',
    Error = 'error',
}
```

### Connection Management

1. Initialize — Set up server with configuration
2. Start — Begin listening for connections
3. Handle requests — Process incoming MCP protocol messages
4. Response — Send structured responses back to client
5. Error handling — Manage connection drops, protocol errors

### Client-Server Communication

```typescript
async function sendMCPMessage(message: unknown): Promise<unknown> {
    // Serialize message following MCP protocol
    // Send to server
    // Parse response
    // Return normalized result
    return message;
}
```

### Error Types

- **ParseError** (-32700): Invalid JSON — Log and disconnect
- **InvalidRequest** (-32600): Invalid request format — Return error response
- **MethodNotFound** (-32601): Unknown method — Tell client method doesn't exist
- **InvalidParams** (-32602): Wrong parameter types — Return specific error
- **InternalError** (-32603): Server internal error — Generic error message
- **ServerError** (Server-specific): Server-specific errors — Map to appropriate error

## Markup & States

### MCP Server Status Display

```typescript
interface MCPServerStatus {
    isConnected: boolean;
    serverName: string;
    connectedAt: Date | null;
    lastError: string | null;
    capabilities: string[];
}
```

### UI States

- **Disconnected**: No server connection — Connect button, server status offline
- **Connecting**: Attempting connection — Spinner, Connecting text
- **Connected**: Active connection — Disconnect button, live status
- **Error**: Connection or protocol error — Error icon, Retry button
- **Rate Limited**: Too many requests — Warning icon, Wait message

### Protocol Message Format

```json
{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/call",
    "params": {
        "name": "get_weather",
        "arguments": { "location": "New York" }
    }
}
```

## Checkpoints

- MCP server initializes without crashes on start
- Server responds to standard MCP initialization requests
- Tool definitions are valid and parsable by clients
- Connection handling works across transport types (stdio, SSE, websocket)
- Error responses follow JSON-RPC 2.0 format
- No `any` types in TypeScript examples
- Accessibility considerations addressed (if UI-exposed)
- Component responsive at breakpoints (320/768/1024/1440)
- No console errors in browser
- Skill documented in skills/README.md
- core-skills-extract.json updated if new
- Pull request created and reviewed

## Done-when

- MCP server can be started and stopped reliably
- Client can successfully call registered tools
- Tool responses are properly formatted and structured
- Error handling covers all MCP protocol error codes
- No `any` types in TypeScript examples
- Performance acceptable (connection < 1s, tool response < 2s)
- Tested with at least 2 different AI model providers
- Documentation updated in skills/README.md
- core-skills-extract.json updated if new
- Pull request created and reviewed

## See also

- skills/automation/mcp-builder.md — MCP builder automation skill
- skills/api/create-api-service.md — Create typed API service

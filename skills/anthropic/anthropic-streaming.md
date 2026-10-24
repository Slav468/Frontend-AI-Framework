---
name: Anthropic Streaming
description: Handling streaming responses from Anthropic Claude models — real-time token display, token accumulation, error recovery, and UI integration patterns.
tier: core
tags:
  - anthropic
  - ai
  - streaming
  - typescript
  - react
category: anthropic
allowed-tools: [browser-use, cline]
composes: [rules/*/api.yml]
requires: [rules/*/general.yml]
globs:
  - '**/*.{ts,tsx,js,py,md}'
alwaysApply: false
anti-patterns:
  - 'Do NOT buffer entire response — defeats the purpose of streaming.'
  - 'Do NOT ignore error states — network failures are common in streaming.'
  - 'Do NOT accumulate tokens indefinitely — implement memory bounds for long streams.'
examples:
  - label: 'Chat interface with live typing effect'
    input: 'User sends message, UI shows tokens as they arrive'
    output: 'React hook managing token stream, UI updates per token, error recovery'
---

# Anthropic Streaming

## Purpose

Handle streaming responses from Anthropic Claude models for real-time UX: live token display, incremental UI updates, and robust error recovery.

## When To Use

- Building chat interfaces with live typing effect
- Reducing perceived latency for long responses
- Showing partial results incrementally
- Working with long-running generation tasks
- Needing token-by-token control over output

## Method

### Streaming Configuration

```typescript
interface StreamingConfig {
  model: 'claude-3-opus-20240229' | 'claude-3-sonnet-20240229' | 'claude-3-haiku-20240307';
  temperature?: number;
  maxTokens?: number;
  systemPrompt?: string;
  onToken?: (token: string) => void;
  onComplete?: (response: string) => void;
  onError?: (error: Error) => void;
}
```

### Token Types

- **Content delta** — Partial text chunks (e.g., `"Hello, "`)
- **Finish reason** — Why generation stopped (e.g., `"end_turn"`)
- **Inner token** — Model's internal tokens (e.g., `"<pause>"`)
- **Tool use** — Structured tool calls (e.g., `{"name": "search", "args": {...}}`)

### React Streaming Hook

```typescript
function useClaudeStreaming(config: StreamingConfig) {
  const [tokens, setTokens] = useState<string[]>([]);
  const [isComplete, setIsComplete] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // Implementation handles SSE or API streaming
}
```

### Streaming States

```typescript
enum StreamingState {
  Idle = 'idle',
  Streaming = 'streaming',
  Complete = 'complete',
  Error = 'error',
}
```

### Token Accumulation

```typescript
const accumulateTokens = (newToken: string) => {
  setTokens(prev => [...prev, newToken]);
  // Update UI incrementally
};
```

### Handling Completion

```typescript
const whenStreamEnds = (fullResponse: string) => {
  setTokens(prev => [...prev, fullResponse]);
  setIsComplete(true);
  onComplete?.(fullResponse);
};
```

### Error Recovery

- **Network errors** — Retry with exponential backoff
- **Context length** — Truncate or summarize previous tokens
- **Rate limits** — Wait and retry, show user-friendly message

## Checkpoints

- Streaming connection establishes promptly
- Tokens arrive at reasonable frequency (not too sparse/dense)
- UI updates smoothly without reflow
- Complete message assembles correctly
- Error states handle network failures gracefully
- Token accumulation prevents memory issues
- Fallback to non-streaming works when stream fails
- No `any` types in TypeScript examples
- Accessibility considerations addressed (announcements for screen readers)

## Done-when

- Streaming works reliably across model types (Haiku, Sonnet, Opus)
- UI shows first token within 500ms (ideal case)
- Full response assembles without lost/duplicate tokens
- Error recovery doesn't break ongoing streams
- Token count matches non-streaming equivalent
- Screen readers announce streaming progress appropriately
- No `any` types in TypeScript examples
- Performance acceptable on mobile devices
- Tested with at least 3 different prompt types
- Documentation updated in skills/README.md

## See also

- `skills/anthropic/anthropic-prompt-engineering.md` — Prompt engineering
- `skills/anthropic/anthropic-api-integration.md` — API integration
- `skills/api/create-api-service.md` — Typed API service

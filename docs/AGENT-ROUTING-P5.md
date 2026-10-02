# P5 — Agent Routing

## Цель

P5 превращает Capability Registry в детерминированную policy-driven систему выбора агента.

```text
Task
 ↓
required capability
 ↓
agent registry
 ↓
capability filter
 ↓
health policy
 ↓
role score
 ↓
command availability
 ↓
deterministic ranking
 ↓
selected agent
```

## Selection model

Каждый кандидат получает score из четырёх независимых компонентов:

- capability — 50%
- health — 30%
- role — 10%
- configured command — 10%

При равном score применяется стабильный tie-break по `agent.id`.

## Health policy

По умолчанию:

- `healthy` = 100
- `unknown` = 70
- `degraded` = 30
- `unhealthy` = 0

Eligibility дополнительно ограничивается `fallbackPolicy.statusesAllowed`.

## Safety

P5 не создаёт и не угадывает команды агента. `command` остаётся host-owned. Если команда не настроена, selection может быть рассчитан и сохранён как evidence, но runtime
не обязан запускать такого агента.

## Evidence

Runtime сохраняет:

- selected agent;
- score components;
- ranked candidates;
- requested capability;
- selection reason;
- registry version.

Событие:

```text
runtime.agent-selection
```

## CLI

```bash
npm run agent:select -- --project=.
```

или:

```bash
npm run agent:select -- --project=. --capability=verify
```

CLI работает read-only и не запускает coding-agent.

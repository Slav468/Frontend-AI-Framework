---
name: supabase-postgres-best-practices
description: Supabase/PostgreSQL best practices — schema design, RLS policies, indexes, migrations, and performance optimization for Supabase-backed applications.
tier: extended
tags: [supabase, postgresql, database, rls, migrations, performance]
categories: [api, database, backend]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
  - '**/*.{ts,tsx,jsx,js,sql,css,scss}'
alwaysApply: false
anti-patterns:
  - "Do NOT skip Row Level Security — it's your primary authorization layer."
  - 'Do NOT use SELECT * — specify columns for performance and security.'
  - 'Do NOT forget indexes on foreign keys and query predicates.'
examples:
  - label: 'Secure multi-tenant data with RLS'
    input: "Users should only see their organization's data"
    output: "CREATE POLICY org_isolation ON documents FOR ALL USING (org_id = current_setting('app.current_org_id')::uuid);"
---

# Supabase/PostgreSQL Best Practices

## Purpose

Apply battle-tested patterns for building robust, secure, and performant applications on Supabase (PostgreSQL). Covers schema design, Row Level Security, migrations, indexing, and common pitfalls.

## When To Use

- Building new Supabase-backed applications
- Auditing existing Supabase schemas
- Optimizing query performance
- Implementing multi-tenant data isolation

## Schema Design

### Use UUIDs for Primary Keys

```sql
id uuid PRIMARY KEY DEFAULT gen_random_uuid()
```

### Explicit Column Lists (Never SELECT \*)

```sql
-- ❌ Bad
SELECT * FROM users;

-- ✅ Good
SELECT id, email, created_at FROM users;
```

### Enum Types for Constrained Values

```sql
CREATE TYPE order_status AS ENUM ('pending', 'paid', 'shipped', 'delivered');
```

### JSONB for Flexible Data

```sql
metadata jsonb DEFAULT '{}'::jsonb
-- Index specific keys: CREATE INDEX ON table USING gin ((metadata->'key'));
```

## Row Level Security (RLS) — Mandatory

### Enable RLS on All Tables

```sql
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
```

### Policy Patterns

```sql
-- Org isolation (multi-tenant)
CREATE POLICY org_isolation ON documents
  FOR ALL USING (org_id = current_setting('app.current_org_id')::uuid);

-- Owner-based access
CREATE POLICY owner_access ON documents
  FOR ALL USING (owner_id = auth.uid());

-- Public read, authenticated write
CREATE POLICY public_read ON posts FOR SELECT USING (true);
CREATE POLICY auth_write ON posts FOR INSERT WITH CHECK (auth.role() = 'authenticated');
```

### Test Policies Thoroughly

```sql
SET ROLE authenticated;
SET LOCAL app.current_org_id = 'org-uuid';
SELECT * FROM documents; -- Should only return org's docs
```

## Migrations

### Naming Convention

```sql
YYYYMMDDHHMMSS_descriptive_name.sql
-- Example: 20240115143000_add_rls_to_documents.sql
```

### Reversible Migrations

```sql
-- Up
CREATE INDEX CONCURRENTLY idx_documents_org ON documents(org_id);

-- Down
DROP INDEX CONCURRENTLY idx_documents_org;
```

### Safe Column Addition

```sql
-- Add nullable first, backfill, then NOT NULL
ALTER TABLE users ADD COLUMN preferences jsonb DEFAULT '{}';
-- Backfill in batches
ALTER TABLE users ALTER COLUMN preferences SET NOT NULL;
```

## Indexing Strategy

### Required Indexes

- Primary keys (automatic)
- Foreign keys (manual — not automatic in PG)
- `WHERE` clause columns
- `JOIN` columns
- `ORDER BY` columns

### Partial Indexes for Common Filters

```sql
CREATE INDEX idx_active_orders ON orders(created_at)
  WHERE status IN ('pending', 'processing');
```

### Composite Indexes for Multi-Column Queries

```sql
-- Query: WHERE org_id = ? AND status = ? ORDER BY created_at
CREATE INDEX idx_org_status_created ON documents(org_id, status, created_at);
```

## Performance

### Connection Pooling (PgBouncer)

- Supabase provides PgBouncer automatically
- Use transaction pooling for serverless
- Session pooling for long-lived connections

### Avoid N+1 with Joins or RPC

```sql
-- ❌ N+1: SELECT * FROM posts; then SELECT * FROM comments WHERE post_id IN (...)
-- ✅ Single query with join or RPC function
SELECT p.*, json_agg(c) as comments
FROM posts p
LEFT JOIN comments c ON c.post_id = p.id
GROUP BY p.id;
```

### Monitor with pg_stat_statements

```sql
SELECT query, calls, mean_exec_time, total_exec_time
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 20;
```

## Anti-patterns

- Do NOT skip Row Level Security — it's your primary authorization layer
- Do NOT use SELECT \* — specify columns for performance and security
- Do NOT forget indexes on foreign keys and query predicates
- Do NOT run heavy migrations during peak traffic — use CONCURRENTLY
- Do NOT store secrets in the database — use Vault/environment variables

## Combines With

- `api/create-api-service` for building typed API clients
- `api/authentication` for auth integration
- `architecture/dependency-review` for database dependency analysis
- `performance/measurement` for query performance monitoring

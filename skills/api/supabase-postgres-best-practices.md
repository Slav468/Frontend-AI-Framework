---
name: Supabase Postgres Best Practices
description: Follows best practices for using Supabase Postgres — Row Level Security policies, migrations, branching workflow, and connection pooling. Ensures secure and scalable database access for frontend applications.
tier: extended
tags:
    - supabase
    - postgres
    - database
    - best-practices
category: api
allowed-tools: [browser-use, cline]
composes: [rules/*/api.yml]
requires: [rules/*/general.yml]
anti-patterns:
    - Do NOT disable Row Level Security in production — open tables leak every tenant's data
    - Do NOT expose the Supabase service_role/anon key in client code or client-visible environment variables
    - Do NOT apply schema changes directly — every change must live in a migration file
    - Do NOT open per-request database connections — always route through pooled connections in production
    - Do NOT write RLS policies that match-all (`true`) — policies must scope rows to the requesting tenant
---

# Supabase Postgres Best Practices

Follow best practices for Supabase Postgres — Row Level Security (RLS), migrations, branching
workflow, and connection pooling — to ensure secure and scalable database access.

## When To Use

- Setting up a new Supabase Postgres database for a frontend application.
- Reviewing or evolving Row Level Security (RLS) policies.
- Establishing migration and branching workflows for database changes.
- Configuring connection pooling for production-scale access.
- Auditing Supabase usage for security and scalability gaps.

## When NOT To Use

- Designing the domain data model itself — use `skills/architecture/domain-modeling.md`.
- Writing API integration code — use `skills/api/create-api-service.md`.
- General architectural evaluation — use `skills/architecture/codebase-design.md`.
- SQL query-level optimization — use `skills/api/api-review.md` for transport-layer concerns.
- Database administration tasks outside Supabase — use `skills/architecture/dependency-review.md`.

## Method

Follow `skills/CONTRACT.md`. Apply the checkpoints below inside each step:

1. **Inspect** the current Supabase setup — auth configuration, existing policies, migration history,
   connection settings.
2. **Review RLS policies** — every table that should be private has RLS enabled and policies that
   enforce row-level access.
3. **Audit migrations** — all schema changes are captured in migration files, never applied ad hoc.
4. **Verify branching workflow** — database changes are tested in preview branches before merge.
5. **Confirm connection pooling** — production usage routes through pooled connections, not direct
   per-request connections.

## Checkpoints

- [ ] Row Level Security is enabled on all tables requiring row-level access control.
- [ ] RLS policies are deny-by-default — explicit grants, not open defaults.
- [ ] Every schema change is captured in a migration file — no ad-hoc SQL applied directly.
- [ ] Database changes are validated in a preview branch before merging to production.
- [ ] Connection pooling is configured (e.g., Supabase Connection Pooler) for production workloads.
- [ ] No service_role keys are exposed in client code or client-visible environment variables.

## Done-when

- Supabase Postgres is configured with Row Level Security policies enforcing row-level access.
- All schema changes are managed through migrations in a branching workflow.
- Connection pooling is in place for production-scale access.
- Documentation exists for the RLS policy matrix and migration workflow.

## See also

- `skills/architecture/domain-modeling.md` — designing the data model.
- `skills/api/create-api-service.md` — writing the API integration.
- `skills/api/api-review.md` — auditing API integration code.
- `skills/architecture/codebase-design.md` — evaluating overall architecture.

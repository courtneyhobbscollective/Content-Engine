## Content Engine module (Phase 1)

This module is organised to keep SaaS foundations clean and future-proof:

- `domain/`: core types and invariants (no I/O)
- `schemas/`: Zod validation + JSON contracts for AI outputs
- `data/`: repositories (Supabase/Postgres queries)
- `services/`: application services (transactions + orchestration across repos)
- `workflows/`: AI workflow steps (prompting + structured outputs)
- `prompts/`: prompt templates (versioned)
- `ui/`: module-specific UI building blocks (kept thin; no DB access)

Future Phase 2/3 additions should land in:
- `integrations/*` (social, analytics, web crawling)
- `workflows/*` (scheduling, publishing, alerts, trends)
- `jobs/*` (queue workers) and/or `events/*` (event pipeline)


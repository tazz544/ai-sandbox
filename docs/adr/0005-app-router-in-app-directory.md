---
id: ADR-0005
title: App Router in src/app
status: accepted
tags: [routing, structure]
date: 2026-12-01
source: PROJECT-SPEC.md §6 (Architektura techniczna)
superseded_by:
---

# ADR-0005 — App Router in src/app

## Decision

Use the Next.js App Router; routes and route handlers live in `src/app/`.

## Why

- `PROJECT-SPEC.md` §6 sets the architecture: App Router, one Planner page and Route Handlers under `src/app/api/`.

## Rejected

- The Pages Router (`pages/`).
- An `app/` directory at the repository root — the project was scaffolded that way and moved to `src/app/` to match `PROJECT-SPEC.md` §6.

## Consequences

- No `pages/` directory and no `app/` directory at the repository root (Next.js ignores `src/app` when a root `app` exists).
- Routing, layouts, loading and error states follow the App Router file conventions (`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/`).
- API endpoints are Route Handlers (`src/app/api/**/route.ts`); their contracts are in `PROJECT-SPEC.md` §7.
- `public/` and the configuration files stay at the repository root.

## Check

- `git ls-files --cached --others --exclude-standard 'pages/*' 'app/*' 'src/pages/*'` prints nothing.

## Changelog

- 2026-12-01 — proposed — drafted by the agent during the SDD setup, from the scaffold defaults (`app/` at the root).
- 2026-12-01 — decision changed to `src/app/` and `app/` moved there, to match `PROJECT-SPEC.md` §6; still proposed.
- 2026-12-01 — accepted — consent: Krzysztof Drozdowski.

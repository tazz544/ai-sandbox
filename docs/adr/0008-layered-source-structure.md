---
id: ADR-0008
title: Layered source structure with a framework-free domain
status: accepted
tags: [structure, conventions]
date: 2026-12-01
source: PROJECT-SPEC.md §6 (Struktura katalogów), §12 (Zasady dla agentów), NFR-11
superseded_by:
---

# ADR-0008 — Layered source structure with a framework-free domain

## Decision

Application code lives in `src/` in five layers — `app`, `domain`, `infrastructure`, `features`, `shared`. `src/domain` is pure TypeScript: it imports nothing from React or Next.js, and the rule engine in it does no I/O.

## Why

- The domain logic (geometry, rules, assessment) is shared by the server and the browser: the browser keeps a copy of the rule engine so that a change of the minima profile recalculates the verdict without fetching the weather again (`PROJECT-SPEC.md` §6, FR-07, NFR-02).
- A pure domain is testable without a framework (NFR-09, NFR-11).

## Consequences

- Where code goes:

  | Folder | Holds |
  | --- | --- |
  | `src/app/` | The Planner page and the Route Handlers (ADR-0005) |
  | `src/app/api/_lib/` | Server-only support code of the Route Handlers — error response, rate limit, request orchestration (ADR-0019) |
  | `src/domain/` | `types.ts`, `schemas.ts`, `geometry/`, `rules/` (one file per rule + index), `profiles.ts`, `assess.ts` |
  | `src/infrastructure/` | `weather/` (the providers, ADR-0011), `geocoding/` |
  | `src/features/` | `planner/`, `result/`, `profiles/` — the UI of each feature |
  | `src/shared/` | Shared UI, unit formatting, the Polish texts (ADR-0015) |
  | `fixtures/` (repository root) | `scenarios/*.json`, `stations.json` |

- A new weather rule is a new row in the table of `PROJECT-SPEC.md` §5, a new file in `src/domain/rules/` and tests of its threshold boundaries.
- A new folder directly under `src/` or at the repository root is a new ADR.

## Details

- The full tree: `PROJECT-SPEC.md` §6.

## Check

- ESLint: `no-restricted-imports` for `src/domain/**` in `eslint.config.mjs` (runs in the Task check and the full gate).
- `git grep --untracked -nE 'from .(react|react-dom|next)(/[^ ]*)?.;?$' -- src/domain` prints nothing.

## Changelog

- 2026-12-01 — proposed — drafted by the agent from `PROJECT-SPEC.md` §6 and §12, on the developer's request to align the ADRs with it.
- 2026-12-01 — accepted — consent: Krzysztof Drozdowski.
- 2026-12-01 — row `src/app/api/_lib/` added to the table, as ADR-0019 (Details) requires when it is accepted — consent: Krzysztof Drozdowski (demo SDD, ADR-0019 acceptance)

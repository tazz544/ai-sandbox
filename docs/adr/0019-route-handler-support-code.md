---
id: ADR-0019
title: Route handler support code in src/app/api/_lib
status: accepted
tags: [structure, conventions]
date: 2026-12-01
source: spec 2026-12-01-124709-assessment-api (F4); PROJECT-SPEC.md §6 (Przepływ żądania), §7
superseded_by:
---

# ADR-0019 — Route handler support code in src/app/api/_lib

## Decision

Server-only code that supports the Route Handlers and is neither domain logic nor external data access — the error response helper, the rate limiter, the orchestration of one request (geometry → `WeatherProvider` → rule engine) — lives in the private folder `src/app/api/_lib/`. A `route.ts` file only reads the request, calls that code and returns the response.

## Why

- The request flow of `PROJECT-SPEC.md` §6 (steps 2–6) needs code that runs only on the server, does I/O and is shared by the three Route Handlers. ADR-0008 gives it no place: `src/domain/` is pure and does no I/O, `src/infrastructure/` holds the external sources (`weather/`, `geocoding/`), `src/shared/` is shared with the browser, and a new folder directly under `src/` needs an ADR anyway.
- Next.js lets project files be colocated in `app` without becoming routes, and a folder prefixed with an underscore is opted out of routing with all its subfolders (`node_modules/next/dist/docs/01-app/01-getting-started/02-project-structure.md:245`, `:257-261`).
- An orchestration function that takes its `WeatherProvider` as an argument can be tested without the network and without module mocking (NFR-09).

## Rejected

- All of it inside each `route.ts` — the error format and the request flow would be written three times, and the flow could be tested only through HTTP-shaped calls with module mocks.
- A new top-level folder (`src/server/`, `src/lib/`) — a sixth layer next to the five of ADR-0008 for three small files.
- `src/infrastructure/` — it would mix the adapters of external sources (ADR-0011) with code that uses them.
- `src/domain/` — the orchestration calls the provider (I/O); the domain stays pure (ADR-0008).

## Consequences

- `src/app/api/_lib/` holds only server code: nothing in `src/features/`, `src/shared/` or `src/domain/` imports from it.
- It imports from `src/domain/`, `src/infrastructure/` and `src/shared/texts.ts`; the weather and geocoding sources stay behind `src/infrastructure/` (ADR-0011).
- A `route.ts` exports only the HTTP method functions; validation uses the schemas of `src/domain/schemas.ts` (ADR-0009).
- Tests sit next to the files (`*.test.ts`), also next to `route.ts`.

## Details

- First files: `errorResponse.ts` (the error format and codes of `PROJECT-SPEC.md` §7), `assessRoute.ts`, `rateLimit.ts` (ADR-0020) — spec `2026-12-01-124709-assessment-api`.
- The table of ADR-0008 ("Where code goes") gets the row `src/app/api/_lib/` when this ADR is accepted.

## Check

- `git grep --untracked -nE 'app/api/_lib' -- src/domain src/features src/shared src/infrastructure` prints nothing.

## Changelog

- 2026-12-01 — proposed — drafted by the agent for spec 2026-12-01-124709-assessment-api.
- 2026-12-01 — accepted — consent: Krzysztof Drozdowski (demo SDD)

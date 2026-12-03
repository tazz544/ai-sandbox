---
spec: ./spec.md
last_run: 2026-12-01
---

> **Spec:** [spec.md](./spec.md) · **Tasks:** [tasks.md](./tasks.md) · **Skill:** [`spec-audit`](../../../.cursor/skills/spec-audit/SKILL.md)

Audit archive (`spec-audit`) — never an input to implementation or Verification. Findings go to `spec.md` (`P#`/`Q#`/Technical notes), to `tasks.md` (Notes / Decisions, fix tasks from the code audit) or to ADRs (with the developer's consent); this file only records them.

# Audit — 2026-12-01-124709-assessment-api

## Runs

One row per run, newest at the bottom.

| Run | Date       | Mode        | Trigger                                     |
| --- | ---------- | ----------- | ------------------------------------------- |
| 1   | 2026-12-01 | plan        | spec-new                                    |
| 2   | 2026-12-01 | code        | spec-implement                            |

## Sketch

The sketch from the last `plan` run — a separate block per task. It is not a contract. Every step names a concrete API (a repo symbol or a library API); "redirect" or "store utilities" without a name is not a step.

The symbols of F2 and F3 are named as the shared plan of the seven specs names them; their final names are read from the code at T0 (P1).

### T1 — Contracts and shared schemas

- Files: `src/domain/types.ts` (add `Waypoint`, `RouteRequest`, `RouteAssessment` as in `PROJECT-SPEC.md` §7; `ApiErrorCode`, `ApiErrorBody`), `src/domain/schemas.ts` (new), `src/shared/texts.ts` (add the validation messages).
- Steps:
  - object shapes → `z.object()`, `z.string()`, `z.number()`, `.min()` / `.max()`, `.optional()` (`zod`).
  - cruise speed 40–160 kt → `z.number().min(CRUISE_SPEED_MIN_KT).max(CRUISE_SPEED_MAX_KT)`.
  - departure time format → `z.iso.datetime()` (UTC `Z` form only).
  - departure time window → `.refine()` comparing `new Date(value).getTime()` with `Date.now()` and `DEPARTURE_MAX_AHEAD_H` (tolerance: Q5).
  - FR-01 distance rule (proposal of Q4) → `.superRefine((request, ctx) => …)` on `routeRequestSchema`: distance from `greatCircle()` (F1) against `ROUTE_MIN_KM` / `ROUTE_MAX_KM`, `ctx.addIssue({ code: 'custom', path, message, params: { code: 'ROUTE_TOO_SHORT' | 'ROUTE_TOO_LONG', … } })`.
  - messages → the `message` / `error` parameter of each check, texts imported from `@/shared/texts`.
- Context: `src/domain/schemas.ts` imports only `zod`, `@/domain/geometry/greatCircle` and `@/shared/texts` — nothing from React or Next.js (ADR-0008).
- Cross-cutting artifacts: `src/shared/texts.ts` — validation messages (Q13). The schema is the one F5 passes to `zodResolver`.

### T2 — Error format (`errorResponse()`)

- Files: `src/app/api/_lib/errorResponse.ts` (new), `src/shared/texts.ts` (add one message per code).
- Steps:
  - code → HTTP status → a constant map `VALIDATION_ERROR` 400, `ROUTE_TOO_SHORT` / `ROUTE_TOO_LONG` 422, `RATE_LIMITED` 429, `WEATHER_PROVIDER_UNAVAILABLE` 502 (§7).
  - response → `Response.json({ error: { code, message, details } }, { status })`.
  - `details` of a failed parse → from the `ZodError` (form: Q7).
- Context: the helper imports the texts from `@/shared/texts`; it takes no request.
- Cross-cutting artifacts: `src/shared/texts.ts` — error messages (Q13); the folder `src/app/api/_lib/` (ADR-0019, P2).

### T3 — Assessment of one request (`assessRoute()`)

- Files: `src/app/api/_lib/assessRoute.ts` (new).
- Steps:
  - route summary → `greatCircle()` (F1).
  - sample points with ETA → `sampleRoute()` (F1).
  - weather of all points in one call, METAR/TAF for A and B, `dataSources` → the `WeatherProvider` passed in as an argument (F3).
  - profile → the built-in profiles of `src/domain/profiles.ts` looked up by `profileId` (F2; an unknown id: Q1).
  - rule results and status of a point → `evaluatePoint()`, `worst()` (F2).
  - segments, verdict, reasons → `aggregate()`, `sortReasons()` (F2).
  - generation time → `new Date().toISOString()`.
  - "no source answered" → the signal of F3 is not caught here; the handler maps it.
- Context: the provider and nothing else is injected; no access to the request, the environment or the clock of the limiter.
- Cross-cutting artifacts: —

### T4 — `POST /api/route/assess`

- Files: `src/app/api/route/assess/route.ts` (new, exports `POST`).
- Steps:
  - body → `await request.json()` in `try`/`catch`; failure → `errorResponse('VALIDATION_ERROR')`.
  - validation → `routeRequestSchema.safeParse(body)`; failure → 422 with the §7 code when only the distance rule failed, else 400 (Q4).
  - scenario name → `request.nextUrl.searchParams.get('scenario')` (Q2).
  - provider → the provider selection of F3 (reads `process.env.WEATHER_PROVIDER`, takes the scenario name).
  - assessment → `assessRoute(request, provider)`; the F3 signal → `errorResponse('WEATHER_PROVIDER_UNAVAILABLE')`.
  - success → `Response.json(assessment)`.
- Context: `request` is the `NextRequest` Next.js passes to the handler; nothing global is read besides the provider selection.
- Cross-cutting artifacts: the route `/api/route/assess` (new).

### T5 — Rate limit (`checkRateLimit()`)

- Files: `src/app/api/_lib/rateLimit.ts` (new), `src/app/api/route/assess/route.ts` (first statement of `POST`).
- Steps:
  - client address → `request.headers.get('x-forwarded-for')`, first comma-separated entry.
  - counter → a module-level `Map<string, { count: number; windowStart: number }>`; window 60 s, limit 30; the clock (`Date.now`) passed as a parameter with a default.
  - over the limit → `errorResponse('RATE_LIMITED')`.
- Context: state lives in the module scope of one Node.js process (ADR-0020, P3).
- Cross-cutting artifacts: —

### T6 — `GET /api/stations/nearest`

- Files: `src/domain/schemas.ts` (add `nearestStationQuerySchema`), `src/app/api/stations/nearest/route.ts` (new, exports `GET`).
- Steps:
  - query → `Object.fromEntries(request.nextUrl.searchParams)`.
  - validation → `nearestStationQuerySchema.safeParse(query)`: `lat`, `lon` as non-empty strings piped to `z.coerce.number()` with the coordinate ranges, `radiusKm` optional with `.default(STATION_RADIUS_DEFAULT_KM)` (range: Q12).
  - lookup → the nearest-station lookup of F3 over `fixtures/stations.json`.
  - answer → `Response.json(station)`; none → `Response.json(null)` (Q12).
- Context: —
- Cross-cutting artifacts: the route `/api/stations/nearest` (new).

### T7 — Geocoding (`searchPlaces()`)

- Files: `src/infrastructure/geocoding/searchPlaces.ts` (new).
- Steps:
  - airfields by ICAO or name → a filter over the station list of F3 (`fixtures/stations.json`) (Q10).
  - places by name → one request to the geocoding source of Q9 through the request helper of F3 (`fetch`, 5 s timeout, one retry after 500 ms) — the endpoint and its parameters cannot be named until Q9 is answered.
  - result → mapped to `Waypoint` (`label`, `lat`, `lon`, `icao?`), cut to `PLACES_MAX_RESULTS`.
  - demo mode → no request to the geocoder when the mock provider is selected (Q11).
- Context: the only module outside `src/infrastructure/weather/` that calls an external address (ADR-0011).
- Cross-cutting artifacts: —

### T8 — `GET /api/places/search`

- Files: `src/domain/schemas.ts` (add `placesSearchQuerySchema`), `src/shared/texts.ts` (its message), `src/app/api/places/search/route.ts` (new, exports `GET`).
- Steps:
  - query → `Object.fromEntries(request.nextUrl.searchParams)`.
  - validation → `placesSearchQuerySchema.safeParse(query)`: `q` trimmed, `.min(PLACES_QUERY_MIN_LENGTH)`.
  - search → `searchPlaces(q)` (T7).
  - answer → `Response.json(places)`.
- Context: —
- Cross-cutting artifacts: the route `/api/places/search` (new).

## Findings

| A#  | Check                                     | Item        | Evidence                                    | Outcome                    |
| --- | ----------------------------------------- | ----------- | ------------------------------------------- | -------------------------- |
| A1  | ADR | T1, T4 | ADR-0009 Consequences: "a new input rule goes into the schema" and "a route handler rejects a body that fails its schema with `VALIDATION_ERROR` (HTTP 400)"; `PROJECT-SPEC.md` §7 gives a distance outside FR-01 the codes `ROUTE_TOO_SHORT` / `ROUTE_TOO_LONG` with HTTP 422 — the distance rule cannot follow both as written | → Q4 |
| A2  | ADR | T2, T3, T5 — `src/app/api/_lib/` | ADR-0008 Consequences ("Where code goes"): no folder for server-only code that does I/O and is not an external source; ADR-0005 Consequences names only `src/app/api/**/route.ts`. Colocation and private folders: `next@16.4.6`, `node_modules/next/dist/docs/01-app/01-getting-started/02-project-structure.md:245`, `:257-261`. The smaller alternative (everything inside each `route.ts`) is listed under Rejected of the draft | → P2 (ADR-0019 proposed) |
| A3  | ADR | T5 | No accepted ADR covers a rate-limit mechanism (NFR-10). `NextRequest` has no `ip` since v15 (`node_modules/next/dist/docs/01-app/02-guides/upgrading/version-15.md:614`); the server sets `x-forwarded-for` from the socket when absent (`node_modules/next/dist/server/base-server.js:604`); in-memory counts are per instance (`node_modules/next/dist/docs/01-app/02-guides/backend-for-frontend.md:866`) | → P3 (ADR-0020 proposed) |
| A4  | Product documentation | T5 | `PROJECT-SPEC.md` §6 request flow step 2: "Route Handler waliduje body Zodem i sprawdza limit zapytań" — the sketch checks the limit first, before the body is read, and counts invalid requests | → Q14 |
| A5  | Product documentation | T6, T8 | `PROJECT-SPEC.md` §7 error table: `VALIDATION_ERROR` — "Body niezgodne ze schematem Zod"; the sketch answers it also for an invalid query string of the two `GET` endpoints | → Q8 |
| A6  | Library-native | T2, T4 — `details` | Q7 proposed a hand-built `{ path, message }` list; `zod@4.6.7` has `treeifyError()` and `flattenError()` (`node_modules/zod/v4/core/errors.d.ts:157`, `:189`, exported at `node_modules/zod/v4/classic/external.d.ts:10`); the methods `.flatten()` / `.format()` are deprecated (`node_modules/zod/v4/classic/errors.d.ts:7-12`) | → Q7 |
| A7  | Library-native | T6, T8 | `z.coerce.number()` runs `Number(value)` (`zod@4.6.7`, `node_modules/zod/v4/core/schemas.js:636-638`): a missing parameter read with `searchParams.get()` (`null`) and an empty one (`''`) would both validate as 0 — the query is read with `Object.fromEntries()` and numbers sit behind a non-empty-string check | → Technical notes (shown 2026-12-01) |
| A8  | Library-native | T1 | `z.iso.datetime()` defaults to `offset: false`, `local: false` (`zod@4.6.7`, `node_modules/zod/v4/core/api.js:284-293`) and its pattern requires seconds (`node_modules/zod/v4/core/regexes.js:98-106`): it accepts the output of `Date.prototype.toISOString()` and rejects "2026-12-02T07:30Z" — the form of F5 must send the `toISOString()` form | → Technical notes (shown 2026-12-01) |
| A9  | Library-native | T4, T6, T8 | With Cache Components a `GET` Route Handler is prerendered unless it reads request data (`next@16.4.6`, `node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md:88`, `:124`); `'use cache'` cannot stand in a handler body (`:144`) — the two `GET` handlers read `request.nextUrl.searchParams` first and cache nothing themselves | → Technical notes (shown 2026-12-01) |
| A10 | Library-native | TT — Route Handler tests | ADR-0003 runs tests in jsdom; `vitest@5.1.2` keeps Node's `Response`, `Headers`, `fetch` and `AbortSignal` there and sets `Request` to a subclass of Node's (`node_modules/vitest/dist/chunks/index.C7Nn66Gy.js:1468-1500`, `:1511-1527`) — the handlers can be called with a `NextRequest` in the configured environment, no per-file override | → Technical notes (shown 2026-12-01) |
| A11 | Library-native | T7 | The step "request to the geocoding source" cannot name its endpoint, parameters and response fields: §8 names two sources and no installed package describes either — unverified | → Q9 |
| A12 | ADR upkeep | T2, T3, T5 — `src/app/api/_lib/` | ADR-0019 Details: "The table of ADR-0008 gets the row `src/app/api/_lib/` when this ADR is accepted"; `docs/adr/0008-layered-source-structure.md` table had no such row | → ADR-0008 (row added, Changelog line, 2026-12-01) |

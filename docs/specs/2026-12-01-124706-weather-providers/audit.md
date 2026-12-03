---
spec: ./spec.md
last_run: 2026-12-01
---

> **Spec:** [spec.md](./spec.md) · **Tasks:** [tasks.md](./tasks.md) · **Skill:** [`spec-audit`](../../../.cursor/skills/spec-audit/SKILL.md)

Audit archive (`spec-audit`) — never an input to implementation or Verification. Findings go to `spec.md` (`P#`/`Q#`/Technical notes), to `tasks.md` (Notes / Decisions, fix tasks from the code audit) or to ADRs (with the developer's consent); this file only records them.

# Audit — 2026-12-01-124706-weather-providers

## Runs

One row per run, newest at the bottom.

| Run | Date       | Mode        | Trigger                                     |
| --- | ---------- | ----------- | ------------------------------------------- |
| 1   | 2026-12-01 | plan        | spec-new                                    |
| 2   | 2026-12-01 | code        | end of implementation                       |

## Sketch

The sketch from the last `plan` run — a separate block per task. It is not a contract. Every step names a concrete API (a repo symbol or a library API); "redirect" or "store utilities" without a name is not a step.

The sketch assumes the proposals of Q1 (one method, `AviationWeatherProvider` wraps the model provider), Q7 (scenario entries by route fraction), Q16 (static import) and ADR-0018 (P3). Another answer changes the block it touches.

### T1 — Interface and mock

- Files: `src/infrastructure/weather/WeatherProvider.ts` (new: `WeatherProvider`, `RouteWeather`, `WeatherProviderUnavailableError extends Error`), `src/infrastructure/weather/MockWeatherProvider.ts` (new), `fixtures/scenarios/clear.json` (new).
- Steps:
  - the contract → `interface WeatherProvider { getRouteWeather(points: SamplePoint[], flight: FlightParams): Promise<RouteWeather> }`, types from `@/domain/types`.
  - read the scenario → static `import clear from '../../../fixtures/scenarios/clear.json'` (`resolveJsonModule`, `tsconfig.json:12`).
  - pick the entry of a point → `point.distanceFromStartKm` divided by the last point's `distanceFromStartKm`, the entry with the nearest `atFraction`.
  - `validTimeUtc` → `new Date(Math.round(Date.parse(point.etaUtc) / 3_600_000) * 3_600_000).toISOString()` (the hour nearest the ETA, hh:30 → the later hour, Q15).
  - `isDay` → the daylight helper of F2 (P2).
  - `fetchedAtUtc` of the scenario's data sources → `now().toISOString()`.
- Context: the clock is a constructor parameter `now: () => Date` (default `() => new Date()`); no network, no environment variable.
- Cross-cutting artifacts: `fixtures/` is created (root folder of ADR-0008).

### T2 — Demo scenarios

- Files: `fixtures/scenarios/fog-in-valley.json`, `fixtures/scenarios/storm-front.json` (new; plus the files Q7 adds), `src/infrastructure/weather/MockWeatherProvider.ts` (the scenario registry).
- Steps:
  - register → one static `import` per file and an object `{ clear, 'fog-in-valley': …, 'storm-front': … }`.
  - look a name up → `Object.hasOwn(scenarios, name)`; an unknown name → the error of Q7(c).
  - a point without data → the "no data" form of Q9.
- Context: —
- Cross-cutting artifacts: the scenario names are the values F4 accepts in `?scenario=` and F6 uses for its manual checks.

### T3 — Stations

- Files: `src/domain/types.ts` (`Station` added), `fixtures/stations.json` (new), `src/infrastructure/weather/stations.ts` (new: `findNearestStation(position: LatLon, radiusKm = 30): Station | null`).
- Steps:
  - read the list → static `import stations from '../../../fixtures/stations.json'`.
  - distance to every station → `distance(point([lon, lat]), point([station.lon, station.lat]), { units: 'kilometers' })` from `@turf/turf`.
  - the nearest one with a distance ≤ `radiusKm`, else `null`.
- Context: —
- Cross-cutting artifacts: `Station` is the response type of F4's `GET /api/stations/nearest`.

### T4 — External requests and cache

- Files: `src/infrastructure/fetchExternalJson.ts` (new), `src/infrastructure/weather/cachedRequests.ts` (new: `fetchModelForecast(url)`, `fetchMetar(url)`, `fetchTaf(url)`).
- Steps:
  - one attempt → `fetch(url, { signal: AbortSignal.timeout(5000) })`, `response.ok`, `response.json()`.
  - retry → on a rejected or non-ok attempt `await new Promise((resolve) => setTimeout(resolve, 500))`, a second attempt, then throw.
  - cache → each function starts with `'use cache'` and calls `cacheLife({ revalidate, expire })` from `next/cache` with `expire` 900 / 300 / 1800 s (Q11d), then returns `{ data: await fetchExternalJson(url), fetchedAtUtc: new Date().toISOString() }` — the fetch time is cached with the data.
- Context: a cached function takes only the URL string (the cache key) and reads no request data; it is never called from a test (ADR-0018 Consequences).
- Cross-cutting artifacts: ADR-0018 (`proposed`); `fetchExternalJson` is reused by the geocoding of F4.

### T5 — Model mapping

- Files: `src/infrastructure/weather/openMeteoMapping.ts` (new: `toPointWeather(hour, flight)`, `estimateCeilingFtAgl(cloudCoverLowPct, temperatureC, dewPointC)`).
- Steps:
  - ceiling → `cloudCoverLowPct >= 62.5 ? (temperatureC - dewPointC) * 400 : 'NONE'`, rounded per Q8; `ceilingEstimated: true`.
  - wind level → the nearest of `[10, 80, 120, 180]` to `convertLength(flight.cruiseAltitudeFtAgl, 'feet', 'meters')` (`@turf/turf`).
  - freezing level → `convertLength(metres, 'meters', 'feet')`.
  - temperature at the cruise altitude → the interpolation of Q3.
  - a value missing in the response → `null`; `source: 'MODEL'`.
- Context: pure functions, no I/O.
- Cross-cutting artifacts: —

### T6 — `OpenMeteoProvider`

- Files: `src/infrastructure/weather/OpenMeteoProvider.ts` (new, `implements WeatherProvider`).
- Steps:
  - round the coordinates → `(Math.round(value / 0.05) * 0.05).toFixed(2)`.
  - build the request → `new URL(…)` + `URLSearchParams` with the coordinate lists, the hourly variables of §8 and the hour window from the first to the last ETA (parameter names: P4).
  - send it → the injected `fetchModelForecast(url)` of T4 (constructor parameter, default the cached function).
  - the hour of a point → the index of the response hour nearest `point.etaUtc` (`Date.parse`), then `toPointWeather()` of T5; `validTimeUtc` = that hour.
  - failure → `catch` → `throw new WeatherProviderUnavailableError()`.
  - sources → `[{ name: 'Open-Meteo', fetchedAtUtc }]`.
- Context: no environment variable, no API key.
- Cross-cutting artifacts: —

### T7 — METAR/TAF reports

- Files: `src/infrastructure/weather/aviationWeatherReports.ts` (new: `getMetar(icao)`, `getTaf(icao)`, the local types `MetarReport`, `TafReport`, `TafPeriod`).
- Steps:
  - requests → `https://aviationweather.gov/api/data/metar?ids=<ICAO>&format=json` (§8) and its TAF counterpart, through the injected `fetchMetar(url)` / `fetchTaf(url)` of T4.
  - decode → visibility in m, the lowest BKN/OVC base in ft, wind and gusts in kt, the phenomena TS / FZDZ / FZRA → WMO 95 / 56 / 66 (P2), per TAF period its validity window and whether it is a TEMPO/PROB group, the raw text, the observation / issue time (response fields: P4).
- Context: pure decoding functions + two request functions; no station → not called.
- Cross-cutting artifacts: —

### T8 — Merge

- Files: `src/infrastructure/weather/mergeWeather.ts` (new: `mergeWeather(model, reports, context)`).
- Steps:
  - TAF covers the ETA → `Date.parse` comparisons with the period window; the more restrictive value per field → `Math.min` (visibility, ceiling) / `Math.max` (gusts, wind) (Q13a); `source: 'MERGED'`, `raw` = the TAF text.
  - TEMPO/PROB group → carried per Q4, never merged as a base value.
  - METAR for A → `Date.parse(departureTimeUtc) - now <= 60 min` and `now - observationTime < 60 min` → the METAR fields of Q13b, `source: 'METAR'`, `raw` = the METAR text.
- Context: pure function; `now` and the point's role (A or B) come in through `context`.
- Cross-cutting artifacts: —

### T9 — `AviationWeatherProvider`

- Files: `src/infrastructure/weather/AviationWeatherProvider.ts` (new, `implements WeatherProvider`, constructor `(inner: WeatherProvider, deps)`).
- Steps:
  - model result → `await this.inner.getRouteWeather(points, flight)` (its `WeatherProviderUnavailableError` passes through).
  - stations → `findNearestStation(points[0])`, `findNearestStation(points.at(-1))` of T3.
  - reports → `Promise.allSettled([getMetar(a), getTaf(a), getMetar(b), getTaf(b)])` — a rejected request never rejects the route weather.
  - merge → `mergeWeather()` of T8 for the first and the last point.
  - sources → the model entry plus one entry per METAR/TAF used, and the "no station" / "unavailable" information in the form of Q14.
- Context: `now: () => Date` and the request functions are constructor parameters.
- Cross-cutting artifacts: —

### T10 — Provider selection

- Files: `src/infrastructure/weather/getWeatherProvider.ts` (new: `getWeatherProvider(scenario?: string): WeatherProvider`).
- Steps:
  - a scenario name → `new MockWeatherProvider(scenario)`.
  - `process.env.WEATHER_PROVIDER === 'mock'` → `new MockWeatherProvider(<default scenario of Q7b>)`.
  - otherwise → `new AviationWeatherProvider(new OpenMeteoProvider())`.
- Context: called by the route handler of F4, which reads `?scenario=` from the request; `WEATHER_PROVIDER` is already set to `mock` for the E2E server (`playwright.config.ts:25`).
- Cross-cutting artifacts: the environment variable `WEATHER_PROVIDER` (ADR-0011).

## Findings

| A#  | Check                                     | Item        | Evidence                                    | Outcome                    |
| --- | ----------------------------------------- | ----------- | ------------------------------------------- | -------------------------- |
| A1  | ADR | T4 | A server-side cache mechanism and a shared request helper are a new way to fetch that no accepted ADR covers: ADR-0011 Consequences only says "Caching, timeouts and retries of the external calls follow `PROJECT-SPEC.md` §8", ADR-0010 covers the client cache only | → P3 (ADR-0018 `proposed`) |
| A2  | Library-native | T4 | `next@16.4.6`: a `'use cache'` helper is shown for a `GET` Route Handler only (`node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md:126-144`); `03-api-reference/01-directives/use-cache.md` says nothing about a cached function that throws, nor about an abort signal inside it — the installed docs do not settle the `POST` handler of F4, failed requests and `AbortSignal.timeout()` | → Q12 (unverified) |
| A3  | Library-native | T4 | `cacheLife({ revalidate })` serves the cached answer once more and refreshes in the background; `expire` is the limit after which the next request waits for fresh data (`node_modules/next/dist/docs/01-app/03-api-reference/04-functions/cacheLife.md:108-129`) — "cache 15 min" of `PROJECT-SPEC.md` §8 does not say which one it means | → Q11 |
| A4  | Library-native | T4, T6, T7, T9 | Arguments of a cached function must be serializable (`use-cache.md:148`), and `cacheLife()` throws outside the Next.js runtime (`node_modules/next/dist/server/use-cache/cache-life.js:16-31`) — an injected `fetch` cannot be an argument of a cached function and a unit test cannot call one. The providers therefore receive the cached request functions through their constructor and the cache key is the request URL | → Technical notes (shown 2026-12-01) |
| A5  | Product documentation | T4, T6 | `PROJECT-SPEC.md` §8 "Cache i limity": a key per point ("współrzędne zaokrąglone do 0,05° + godzina") and one request for all points of a route cannot both hold with a cache keyed by function arguments (`use-cache.md:79-88`) | → Q11 |
| A6  | ADR | T1, T2, T3 | ADR-0006 Decision: imports across folders go through `@/*`, which points at `src/` (`tsconfig.json:21-23`); ADR-0008 puts `fixtures/` at the repository root, outside the alias — the sketch imports the fixtures with a relative path | → Q16 |
| A7  | Product documentation | T5 | `PROJECT-SPEC.md` §5 R-WIND: the level nearest the cruise altitude of 10, 80, 120, 180 m (1000 ft = 305 m → 180 m); board 3 labels the mean wind "na 80 m" for a 1000 ft cruise (`.design/board-3.html:250`), and `PointWeather` (§7) has no field for the level | → Q10 |
| A8  | Product documentation | T5 | Board 3 shows the inputs of the ceiling estimate (`.design/board-3.html:601-608`); `PointWeather` (§7) carries only the result and `ceilingEstimated` | → Q5 |
| A9  | Product documentation | T9 | `RouteAssessment.dataSources` (§7) is `{ name; fetchedAtUtc }[]`; board 2 shows the kind, the station, the point and the issue time of each source and a "no station within 30 km of B" warning (`.design/board-2.html:494-516`); NFR-03 needs "source failed" to be told apart | → Q14 |
| A10 | Product documentation | T3 | `PROJECT-SPEC.md` §7 uses `Station` in `GET /api/stations/nearest` without defining it; §8 gives no fields or region for `fixtures/stations.json` | → Q6 |
| A11 | Simplicity | T8 | The compared elements: an extra optional field of `PointWeather` for TEMPO/PROB values + a cap in the rule engine, against no TEMPO/PROB handling in the MVP (the base TAF forecast only); the smaller alternative leaves `PointWeather` of §7 unchanged but drops a sentence of §5 step 3 | → Q4 |
| A12 | Simplicity | T5, T7, T8 | Ten new files in `src/infrastructure/weather/` against the four of `PROJECT-SPEC.md` §6: `openMeteoMapping.ts` could live in `OpenMeteoProvider.ts`, and `aviationWeatherReports.ts` + `mergeWeather.ts` in `AviationWeatherProvider.ts` (seven files, the same exports) — at the cost of files that mix requests with pure mapping | → Q17 |
| A13 | Library-native | T5, T7 | External JSON is narrowed by hand in the sketch although `zod@4.6.7` is installed (`package.json`); ADR-0009 Decision places Zod schemas in `src/domain/schemas.ts` for forms and route handler bodies and says nothing about responses of external APIs | → Q18 |
| A14 | Reuse | T3, T5 | No hand-written haversine or unit factor: `distance(from, to, { units })` (`node_modules/@turf/distance/dist/esm/index.d.ts:25`) and `convertLength(length, originalUnit, finalUnit)` (`node_modules/@turf/helpers/dist/esm/index.d.ts:455`) from `@turf/turf@7.4.0`, as in spec `2026-12-01-124657-route-geometry` (its A1); ADR-0014 Consequences | → Technical notes (shown 2026-12-01) |

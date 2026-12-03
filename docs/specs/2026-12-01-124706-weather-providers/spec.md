---
id: 2026-12-01-124706-weather-providers
title: F3 Weather providers
status: Done
owner: Krzysztof Drozdowski
ticket:
created: 2026-12-01
approved: 2026-12-01
---

> **Files:** [tasks.md](./tasks.md) · [to-tests-handoff.md](./to-tests-handoff.md) _(only on the developer's request — `handoff <id> <template>`)_ · **Statuses:** [Status tables](../../sdd/03-status-model.md) · **Process:** [SDD process](../../sdd/README.md)

# F3 Weather providers

## Summary

The server-side weather data layer in `src/infrastructure/weather/`: the `WeatherProvider` interface, `MockWeatherProvider` with the demo scenarios first, then the live Open-Meteo (model forecast) and AviationWeather (METAR/TAF) providers with their merge, cache, timeout and failure behaviour. It is the third of seven specs (F1–F7 of `PROJECT-SPEC.md` §12); the assessment API (F4) calls it between the route geometry (F1) and the rule engine (F2).

## Motivation

Before a VFR flight the pilot collects METAR, TAF and model forecasts from several sources and judges them along the route (`PROJECT-SPEC.md` §1; story 7 of §3) — this layer collects them for every sample point at its ETA and says where each value comes from. The demo must not depend on the network or on the current weather (§8 "Tryb demo", §12 risks). Feature F3 of `PROJECT-SPEC.md` §12; no ticket.

## Requirements

Observable behaviour only, no implementation. Every requirement is testable and ends with the `FR-` / `NFR-` ids of [PROJECT-SPEC.md](../../../PROJECT-SPEC.md) it delivers, in parentheses; one that no id covers is new scope and needs a `Q#`.

- R1. Weather for a route is read through one interface, `WeatherProvider`: for the ordered sample points of a route and the flight parameters it returns one `PointWeather` per point, in the same order, and the list of data sources with the time each was fetched. (FR-04)
- R2. Demo mode: `MockWeatherProvider` serves a named scenario from `fixtures/scenarios/` — `clear`, `fog-in-valley`, `storm-front` — for any route and departure time, without a network request; it is selected by a scenario name or by `WEATHER_PROVIDER=mock`. (FR-04, NFR-09)
- R3. The live model forecast is fetched from Open-Meteo for all sample points of a route in one request, and every point gets the values of the forecast hour nearest its ETA. (FR-04, NFR-01)
- R4. The model values are returned in the units and the meaning of `PointWeather`: visibility in m; the cloud ceiling estimated from the low cloud cover, the temperature and the dew point, and marked as estimated; the mean wind at the level nearest the cruise altitude and the gusts at 10 m, in kt; the temperature at the cruise altitude; the freezing level in ft AMSL; CAPE; the WMO weather code. (FR-04)
- R5. For a position the system finds the nearest station with METAR/TAF within 30 km in the station list kept in the repository, or reports that there is none. (FR-04)
- R6. For points A and B the system also fetches the METAR and the TAF of that station and combines them with the model: when the TAF covers the ETA, the more restrictive value of the model and the TAF is used, and TEMPO and PROB groups can raise the status to MARGINAL at most; when the departure is within 60 min and the METAR for A is less than 60 min old, point A uses the observation instead of the forecast. The point says which source its values come from and carries the raw report. (FR-04)
- R7. Missing data never blocks the result: a point whose data is unavailable is returned without values, so that the rule engine gives it UNKNOWN; a failure of the METAR/TAF source leaves the model-only result, and the returned sources say that METAR/TAF was not available. (FR-04, NFR-03)
- R8. When the model source does not answer, the request for the route weather fails with a distinct "weather provider unavailable" error instead of a partial result. (FR-04)
- R9. Every external request has a timeout of 5 s and is retried once after 500 ms; responses are cached on the server — the model forecast for 15 min under a key of the coordinates rounded to 0.05° and the hour, a METAR for 5 min, a TAF for 30 min. (FR-04, NFR-01)
- R10. External weather APIs are called only by server code in `src/infrastructure/weather/`, without an API key. (NFR-10)

## Out of scope

- Statuses and the verdict — the second half of the Given/When/Then of FR-04 ("punkt dostaje status UNKNOWN, a werdykt ogólny nie może być lepszy niż MARGINAL") is delivered by `2026-12-01-124701-rule-engine` (F2). This spec returns data only; it never returns a `Status`.
- The route handlers (`POST /api/route/assess`, `GET /api/stations/nearest`), the error format and the mapping of the "weather provider unavailable" error to `WEATHER_PROVIDER_UNAVAILABLE` 502, the rate limit, reading `?scenario=` from the request, the Zod schemas and the integration tests of the route handlers with `MockWeatherProvider` (NFR-09) — `2026-12-01-124709-assessment-api` (F4). This spec delivers the functions they call.
- Geocoding (`src/infrastructure/geocoding/`, `GET /api/places/search`) — F4.
- Checks that need a running route handler: one request against the live APIs for a real route, the cache reused by a second identical request, and the response time of NFR-01 — manual ACs of F4. Here the network is always replaced in the tests.
- Every UI — the "Źródła danych" block, `SourceBadge`, the raw METAR/TAF and the "Jak oszacowano pułap" block: `2026-12-01-124716-result-view` (F6); the loading and the data-source error states: `2026-12-01-124712-planner-ui` (F5).
- The sunrise/sunset calculation of R-DAYLIGHT — F2; this spec only fills `isDay` (P2).
- A second model source, paid sources, SIGMET/AIRMET/NOTAM (`PROJECT-SPEC.md` §11) and an automatic refresh of `fixtures/stations.json` (§8: fetched once).

## Technical notes

Constraints and touch points, not a design. Refer to decisions in ADRs and to the area rules — do not make them again here.

- ADRs: ADR-0003, ADR-0006, ADR-0008, ADR-0011, ADR-0014. The caching mechanism and the shared request helper are not covered by an accepted ADR — see P3.
- Product documentation: §12 F3 and the risks table; FR-04 (§4); §5 algorithm steps 2–4 and the "Uwagi" column of the rule table (the data every rule reads); §6 request flow step 4 and the directory tree (`infrastructure/weather/`, `fixtures/`); §7 `PointWeather`, `RouteAssessment.dataSources`, `Station` (named in the endpoint table, not defined), the error code `WEATHER_PROVIDER_UNAVAILABLE`; §8 whole (the sources table, "Pułap chmur z modelu", "Cache i limity", "Tryb demo"); NFR-01, NFR-03, NFR-09, NFR-10 (§9); §10 states 5–6 (the results the scenarios must be able to show).
- Design: — (no UI). Boards used only as cross-checks in the open questions: board 2 "Wynik oceny" — the "Źródła danych" block (`.design/board-2.html:491-520`); board 3 "Szczegóły odcinka" — the wind level label (`.design/board-3.html:250`), "Jak oszacowano pułap" (`:601-608`), "Dane źródłowe" (`:613-621`); board 5 "Stany i komponenty" — the four verdict variants (`.design/board-5.html:52-309`).
- Affected areas: `src/infrastructure/weather/WeatherProvider.ts`, `MockWeatherProvider.ts`, `OpenMeteoProvider.ts`, `AviationWeatherProvider.ts` (the four files of §6), `openMeteoMapping.ts`, `aviationWeatherReports.ts`, `mergeWeather.ts`, `stations.ts`, `cachedRequests.ts`, `getWeatherProvider.ts` (all new, same folder); `src/infrastructure/fetchExternalJson.ts` (new, shared with the geocoding of F4); `src/domain/types.ts` (`Station` added); `fixtures/scenarios/clear.json`, `fog-in-valley.json`, `storm-front.json`, `fixtures/stations.json` (new).
- Reference implementation: none — `src/infrastructure/` does not exist yet. The pure helpers follow the pattern of `2026-12-01-124657-route-geometry` (named exported functions, types from `@/domain/types`, the test next to the file); this spec sets the pattern for `src/infrastructure/geocoding/` (F4): requests through `fetchExternalJson`, cached in a small function of its own, no external host named outside `src/infrastructure/`.
- Reuse: `LatLon`, `FlightParams`, `SamplePoint` (F1); `PointWeather` and the daylight helper (F2, P1/P2); `distance()` from `@turf/turf` for the station distance (ADR-0014) — no hand-written haversine. Nothing else exists in the repo.
- APIs:
  - Station distance: `distance(point([lon, lat]), point([lon, lat]), { units: 'kilometers' })` from `@turf/turf`; metres → feet: `convertLength(m, 'meters', 'feet')` from `@turf/turf`.
  - External request: the platform `fetch(url, { signal: AbortSignal.timeout(5000) })`, wrapped once in `fetchExternalJson(url)` — a failed attempt (network error, timeout, non-2xx status) is repeated once after 500 ms, a second failure rejects.
  - Server cache (P3, ADR-0018 `proposed`): the Next.js `'use cache'` directive with `cacheLife()` from `next/cache` in the three functions of `cachedRequests.ts` (model forecast, METAR, TAF); their only argument is the request URL, which is the cache key. The providers receive these functions through their constructor (default: the cached ones), so the tests pass fakes and never call `cacheLife()`, which throws outside the Next.js runtime.
  - Fixtures: static JSON `import` (`resolveJsonModule`) of the three scenario files and of `stations.json` — no file-system read at request time (Q16).
  - The clock: "now" (for §5 step 4) is passed to the provider (`now: () => Date`, default `() => new Date()`), never read inside a cached function.
  - Provider selection: `getWeatherProvider(scenario?: string)` reads `process.env.WEATHER_PROVIDER`; F4 passes the scenario name it read from the request.
- Routes & URL state: — (the route handlers and `?scenario=` are F4; this spec only receives the scenario name as an argument).
- Data & contracts: `src/domain/types.ts` gets `Station` (shape: Q6); `PointWeather` (§7) is used as written unless Q4, Q5, Q9 or Q10 extend it. `WeatherProvider.ts` holds the interface, its result type `RouteWeather` (`points: PointWeather[]`, `dataSources` in the shape of `RouteAssessment.dataSources` — Q14) and `WeatherProviderUnavailableError`; none of them is a §7 contract. External reads: the Open-Meteo Forecast API with the hourly variables listed in §8, the AviationWeather Data API (`/api/data/metar?ids=<ICAO>&format=json` and its TAF counterpart) — request parameters and response fields beyond what §8 names are confirmed in P4. Cache lifetimes and keys: §8 "Cache i limity" (Q11). No Zod schema: the request schemas are F4's; a scenario name is checked against the known scenarios.
- Texts: — (the `name` of a data source is an identifier such as `Open-Meteo`; the Polish wording of the sources block is F6's — Q14).
- Styling: —
- Deviations from guidelines: `fixtures/` lies outside `src/`, so the `@/*` alias (ADR-0006) cannot reach it — the fixture files are imported with a relative path (Q16).

## Prerequisites

Conditions that must hold before implementation: missing dependencies, code that diverges from an accepted ADR without a State entry, an ADR awaiting the developer's acceptance (`P#. ADR-NNNN proposed — accept? — open`), decisions needed. None = write "—".
Every item ends with a state: `open` · `resolved: <decision> (YYYY-MM-DD)` · `→ T<n>` (turned into a task with the user's consent).

- P1. resolved: resolved for demo (2026-12-01)
- P2. resolved: resolved for demo (2026-12-01)
- P3. resolved: resolved for demo (2026-12-01)
- P4. resolved: resolved for demo (2026-12-01)
## Acceptance criteria

Every AC points to its requirement(s) and the way it is verified: `[auto]` — a unit test written after the solution is accepted, `[manual]` — a scenario checked by a person at acceptance. Every AC describes an observable outcome (the address the user lands on, the text shown, the request sent), not an internal function call; it names no test files or titles. Results are recorded in `tasks.md` → Verification, not here.

- AC1 (R1, R2) [auto] — Given the scenario `clear` and a route of 9 sample points, when the route weather is requested from `MockWeatherProvider`, then the result has 9 `PointWeather` entries in the order of the points, at least one data source with a `fetchedAtUtc` in ISO 8601, and no network request is sent.
- AC2 (R2) [auto] — Given the same scenario, when the weather is requested for a route of 3 points and for a route of 31 points with another departure time, then the result has 3 and 31 entries, and the `validTimeUtc` of every entry is the full hour nearest the ETA of its point.
- AC3 (R2) [auto] — Given a flight at 1000 ft AGL, when each scenario is read, then `clear` has every point inside the GO range of the "Standardowy VFR" thresholds of §5 (visibility ≥ 5000 m, ceiling `'NONE'` or ≥ 1500 ft, wind ≤ 25 kt, gusts ≤ 30 kt, no thunderstorm or freezing-precipitation code), `fog-in-valley` has at least one point with `visibilityM` < 1500, and `storm-front` has at least one point with a `weatherCode` of 95–99.
- AC4 (R2) [auto] — Given the scenario name `fog-in-valley`, when a provider is selected, then the weather comes from that scenario whatever `WEATHER_PROVIDER` is; given no scenario name and `WEATHER_PROVIDER=mock`, then it comes from the default scenario (Q7); given neither, then requesting the weather sends a request to Open-Meteo.
- AC5 (R3, R9) [auto] — Given a route of 9 sample points, when the live weather is requested, then exactly one request is sent to Open-Meteo; it carries 9 coordinate pairs, each rounded to 0.05° (51.1027, 16.8858 → 51.10, 16.90; 50.8989, 15.7856 → 50.90, 15.80), and the hourly variables of §8.
- AC6 (R3) [auto] — Given an hourly forecast with different values at 08:00Z and 09:00Z, when a point has the ETA 08:20Z, then it gets the 08:00Z values and `validTimeUtc` `…T08:00:00.000Z`; with the ETA 08:40Z it gets the 09:00Z values.
- AC7 (R4) [auto] — Given a low cloud cover of 88%, T = 3.1°C and Td = 0.85°C, when the model values are mapped, then `ceilingFtAgl` is 900 and `ceilingEstimated` is `true`; given T = 8°C, Td = 5°C and a cover of exactly 62.5%, then `ceilingFtAgl` is 1200; given a cover of 62.4%, then `ceilingFtAgl` is `'NONE'`.
- AC8 (R4) [auto] — Given a forecast with different wind speeds at 10, 80, 120 and 180 m, when the cruise altitude is 200 ft AGL (61 m), then `windSpeedKt` and `windDirectionDeg` are the 80 m values; when it is 1000 ft AGL (305 m), they are the 180 m values (Q10); `windGustKt` is always the 10 m gust; all speeds are in kt.
- AC9 (R4) [auto] — Given a model hour with visibility 4000 m, a freezing level of 1000 m, CAPE 350 J/kg and weather code 61, when it is mapped, then `visibilityM` is 4000, `freezingLevelFtAmsl` is 3281 (±1), `capeJkg` is 350, `weatherCode` is 61, `source` is `'MODEL'` and there is no `raw`; `tempAtCruiseC` follows Q3.
- AC10 (R5) [auto] — Given a station list with EPWR at its airport position, when the nearest station is looked up for 51.1027° N, 16.8858° E, then the result is EPWR; given two stations within 30 km, then the nearer one; given no station within 30 km (50.8989° N, 15.7856° E with the nearest station 60 km away), then the result is "none".
- AC11 (R6) [auto] — Given a model forecast for A with visibility 7000 m and no ceiling, and a TAF of A's station whose period covering the ETA has visibility 4000 m and `BKN018`, when the weather is requested, then point A has `visibilityM` 4000, `ceilingFtAgl` 1800, `ceilingEstimated` `false`, `source` `'MERGED'` and the TAF text in `raw`; given a TAF that does not cover the ETA, then point A keeps the model values and `source` `'MODEL'`.
- AC12 (R6) [auto] — Given a TAF whose base forecast has visibility 6000 m and a TEMPO group covering the ETA with 1000 m, when the weather is merged, then `visibilityM` of the point is not 1000 — the TEMPO value is never merged as a base value; how it is carried so that the status rises to MARGINAL at most follows Q4.
- AC13 (R6) [auto] — Given now = 07:00Z, a departure at 07:30Z and a METAR of A's station observed at 06:30Z with visibility 3000 m, `BKN008` and gusts of 22 kt, when the weather is requested, then point A has `visibilityM` 3000, `ceilingFtAgl` 800, `ceilingEstimated` `false`, `windGustKt` 22, `source` `'METAR'` and the METAR text in `raw`; given the same METAR observed at 05:55Z, or a departure at 09:00Z, then point A keeps the forecast values.
- AC14 (R7) [auto] — Given AviationWeather answers neither attempt, when the live weather is requested, then the result is still returned: every point has its model values, A and B have `source` `'MODEL'`, and the returned sources say that METAR/TAF was not available (form: Q14).
- AC15 (R7) [auto] — Given no station within 30 km of B, when the live weather is requested, then no METAR or TAF request is sent for B and point B has `source` `'MODEL'`.
- AC16 (R7) [auto] — Given a model response without values for the hour of one point, when the live weather is requested, then that point is returned without values (form: Q9) and the other points are unchanged.
- AC17 (R8) [auto] — Given Open-Meteo answers neither attempt, when the live weather is requested, then the request fails with `WeatherProviderUnavailableError` and no partial result is returned.
- AC18 (R9) [auto] — Given an external request whose first attempt fails, when the second attempt 500 ms later succeeds, then the data is returned and exactly 2 requests were sent; given both fail, then exactly 2 requests were sent and the call fails; an attempt that has no answer after 5 s is aborted.
- AC19 (R9) [auto] — Given two routes whose points fall into the same 0.05° cells and the same forecast hours, when the live weather is requested for each, then the two Open-Meteo requests are identical (the same URL) — the cache key of the model forecast.
- AC20 (R9) [manual] — Scenario: read `src/infrastructure/weather/cachedRequests.ts` — the model forecast, the METAR and the TAF function each have the cache directive and a lifetime of 15 min, 5 min and 30 min; the reuse of a cached response by a second request is checked in F4.
- AC21 (R1) [auto] — Given a live request in which A's TAF was merged, when the result is read, then `dataSources` has an entry for Open-Meteo and an entry for the TAF, each with the `fetchedAtUtc` of the moment its response was fetched (names and further fields: Q14).
- AC22 (R10) [manual] — Scenario: `git grep --untracked -nE 'open-meteo\.com|aviationweather\.gov' -- src ':!src/infrastructure'` prints nothing, and no file under `src/infrastructure/` starts with `'use client'`.

## Open questions

All must be resolved before `Approved`. Do not delete — mark: `Q1. ~~question~~ → answer (YYYY-MM-DD)`.

- Q1. ~~§6 names one interface `WeatherProvider` and three implementations, but their data is disjoint: Open-Meteo gives the model for every point, AviationWeather gives METAR/TAF only for the stations at A and B, and §6 says the provider "łączy je". What is the shape of the interface and who merges?~~ → one method `getRouteWeather(points: SamplePoint[], flight: FlightParams): Promise<RouteWeather>` (2026-12-01)
- Q2. ~~§7 describes `WEATHER_PROVIDER_UNAVAILABLE` as "źródło główne i zapasowe nie odpowiadają", but §8 lists only one model source. Is there a backup source in the MVP?~~ → no — the error is raised when Open-Meteo fails after the retry (also when METAR/TAF for A and B are available), and a METAR/TAF failure alone never raises it (NFR-03). (2026-12-01)
- Q3. ~~§8 lists "temperatura na poziomach ciśnienia" for `tempAtCruiseC`, but the cruise altitude is in ft AGL and pressure levels are heights above sea level that change with the weather. How is the temperature at the cruise altitude derived?~~ → request the temperature and the geopotential height of the levels 1000–700 hPa plus the terrain elevation of the point, and interpolate linearly at elevation + cruise altitude (2026-12-01)
- Q4. ~~§5 step 3: "grupy TEMPO i PROB podnoszą status najwyżej do MARGINAL". The status is computed by the engine from `PointWeather` alone, also in the browser after a profile change (FR-07), and `PointWeather` holds one value per parameter. How is a TEMPO/PROB value carried?~~ → an optional field of `PointWeather` with the TEMPO/PROB values (`tempo?: { visibilityM?, ceilingFtAgl?, windGustKt?, weatherCode? }`) that the engine evaluates with the same rules and caps at MARGINAL (2026-12-01)
- Q5. ~~Board 3 shows how the ceiling was estimated — "Zachmurzenie niskie 88% ≥ 62,5% (BKN)" and "(T − Td) × 400 = (3,1 − 0,85) × 400 = 900 ft AGL" (`.design/board-3.html:601-608`) — but `PointWeather` carries neither the low cloud cover nor T and Td. Is the contract extended (~~ → an optional `ceilingEstimate?: { cloudCoverLowPct, temperatureC, dewPointC }` filled when `ceilingEstimated` is `true`), or does the block of board 3 show only the formula? F6 builds on the answer. (2026-12-01)
- Q6. ~~§7 uses `Station` without defining it, and §8 does not say which fields and which region `fixtures/stations.json` holds or how it is produced.~~ → `Station extends LatLon { icao: string (2026-12-01)
- Q7. ~~§8 names the scenario files but not their format, and a scenario must fit any route and departure time. (a) Format —~~ → a list of entries `{ atFraction: 0–1, weather: <the PointWeather fields without isDay and validTimeUtc> }` (2026-12-01)
- Q8. ~~The risks table of §12 lists "konserwatywne zaokrąglanie" of the estimated ceiling without a rule.~~ → the estimate is rounded down to full 100 ft (the examples of §8 and of board 3 — 1200 ft and 900 ft — stay unchanged). (2026-12-01)
- Q9. ~~FR-04: a point without data gets UNKNOWN — but `PointWeather` has four fields that cannot be empty (`isDay`, `source`, `validTimeUtc`, `ceilingEstimated`). How is "no data" returned?~~ → a `PointWeather` whose nullable values are all `null`, with `ceilingEstimated: false`, `source: 'MODEL'`, `validTimeUtc` = the hour nearest the ETA and `isDay` from the helper (2026-12-01)
- Q10. ~~§5 says R-WIND uses the wind "na wysokości najbliższej przelotowi (10, 80, 120 lub 180 m)" — for 1000 ft AGL (305 m) that is 180 m — but board 3 labels the mean wind "na 80 m" for a 1000 ft cruise (`.design/board-3.html:250`), and `PointWeather` has no field saying which level was used although the board shows it. Is the level the nearest of the four~~ → (proposal; the board's label is illustrative), and is `PointWeather` extended with `windLevelM` so that F6 can show it? (2026-12-01)
- Q11. ~~§8: "prognoza modelowa: cache 15 min, klucz = współrzędne zaokrąglone do 0,05° + godzina" and "wszystkie punkty trasy w jednym zapytaniu". A key per point and one request per route do not fit together without a hand-written store. (a) Is the key the whole request — the list of rounded coordinates plus the forecast hours asked for (~~ → the request URL, with ADR-0018), or literally one entry per point and hour (then only the points missing from the cache are requested, through a hand-written in-memory store)? (b) Is the forecast r… (2026-12-01)
- Q12. ~~(unverified) The installed Next.js docs show a `'use cache'` helper called from a `GET` Route Handler only; they do not say whether it caches when called from the `POST` handler of `/api/route/assess`, whether a call that throws is kept in the cache, or how `AbortSignal.timeout()` behaves inside a cached function. Accept ADR-0018 with these three points checked in the first task that uses it (a failure → change control), or decide for the hand-written in-memory store now?~~ → accept ADR-0018; verify the three points in the first task that uses `'use cache'` (failure → change control) (2026-12-01)
- Q13. ~~§5 steps 3–4 leave the merge open. (a) "Bardziej restrykcyjna wartość z modelu i TAF" — for which fields?~~ → the lower visibility, the lower ceiling (a number beats `'NONE'`), the higher gust and mean wind, and the TAF phenomena TS / FZDZ / FZRA replacing the model's `weatherCode` (P2) (2026-12-01)
- Q14. ~~`RouteAssessment.dataSources` is `{ name; fetchedAtUtc }[]`, but board 2 shows per source its kind, the station and the point ("TAF — EPWR (punkt A) … Wydany 17:00Z") and the warning "Brak lotniska z METAR/TAF w promieniu 30 km od B" (`.design/board-2.html:494-516`), and NFR-03 wants the UI to say that the result is based on the model only when the METAR/TAF source failed. The contract cannot tell "no station" from "source failed", nor carry the station and the issue time.~~ → each entry also gets `kind: 'MODEL' | 'METAR' | 'TAF'`, `status: 'OK' | 'NO_STATION' | 'UNAVAILABLE'` and the optional `point: 'A' | 'B'`, `stationIcao`, `issuedAtUtc` — F4 and F6 build on the answer. (2026-12-01)
- Q15. ~~"Godzina najbliższa ETA" (§5 step 2): which hour is taken for an ETA exactly at hh:30 (~~ → the later one), and what does a point get whose ETA lies beyond the last forecast hour of the response (proposal: no data — Q9)? (2026-12-01)
- Q16. ~~§8 says the mock "czyta scenariusze z `fixtures/scenarios/*.json`". `fixtures/` is outside `src/`, where the `@/*` alias of ADR-0006 does not reach. Are the fixtures imported statically with a relative path (~~ → a new scenario = a file + one import line (2026-12-01)
- Q17. ~~The plan has ten new files in `src/infrastructure/weather/`, §6 names four. Keep the pure parts in files of their own — `openMeteoMapping.ts`, `aviationWeatherReports.ts`, `mergeWeather.ts` (~~ → requests and pure mapping stay apart and are tested apart) — or fold them into `OpenMeteoProvider.ts` and `AviationWeatherProvider.ts` (seven files)? (2026-12-01)
- Q18. ~~How are the JSON responses of the external APIs checked before they are mapped? ADR-0009 places Zod schemas in `src/domain/schemas.ts` for forms and route handler bodies and says nothing about external responses.~~ → no schema — the mapping functions read each field defensively and a missing or non-numeric value becomes `null` (the point then gets UNKNOWN for that rule) (2026-12-01)

## Changelog

Empty until `Approved`. Afterwards every change to the body of this file: `YYYY-MM-DD — <what changed> — <why> — consent: <user>`.

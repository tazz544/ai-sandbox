---
spec: ./spec.md
---

> **Spec:** [spec.md](./spec.md) (status lives only there) · **Handoff:** [to-tests-handoff.md](./to-tests-handoff.md) _(on request)_ · **Statuses:** [Status tables](../../sdd/03-status-model.md) · **Checks:** [Task check](../../sdd/06-tasks-and-checks.md#task-check) · [End check](../../sdd/06-tasks-and-checks.md#end-check) · [Tests](../../sdd/06-tasks-and-checks.md#tests-verification-after-accept-id)

# Tasks — 2026-12-01-124706-weather-providers

## Tasks

- One task = one vertical slice (type correctness is checked once, by the End check). A new domain function, weather rule, provider, endpoint or component: every artifact it needs to be complete (a domain function with its types; a weather rule with its index entry, thresholds and message; an endpoint with its Zod schema and error responses; a component with its prop types, styles and texts) in one task — **without its unit test**. A new/changed file consumed by a generator: the file + regeneration of the generated artifact in one task.
- **Status** — values from the Status tables; at most one `in progress`. The reason for `blocked`/`dropped` — briefly in the Notes column.
- **Task check after every task** — lint and format on the task's files. A task is `done` when it is implemented and the Task check passes.
- **End check once, before `Verification`** — after the code audit: the project type check and the existing tests related to the changed files. A failure → a fix task.
- **Tests only after acceptance** — `TT` starts after `accept <id>`; the tests lock in the behaviour the developer accepted.

| ID  | Status | Task                                                                                                                                                                                                                                                            | Files                          | Covers | Notes |
| --- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ------ | ----- |
| T0  | done   | Preflight: read the ADR index and the ADRs from `spec.md` → ADRs, the area rules for the area, the sections of `PROJECT-SPEC.md` from `spec.md` → Product documentation, the boards of `docs/design.html` from `spec.md` → Design. Record in Notes / Decisions (without these entries T0 is not `done`): `<TARGET>` (the merge-request target branch, `origin/main` by default), the reference implementation (path), the ADRs read, the `PROJECT-SPEC.md` sections and design boards read, any stack-specific End check inputs, the resolution of every `P#` | —                              | P*     |       |
| T1  | done   | Interface and mock: `WeatherProvider`, its result type `RouteWeather` and `WeatherProviderUnavailableError`; `MockWeatherProvider` serving a scenario for any route and departure time; the scenario `clear` | `src/infrastructure/weather/WeatherProvider.ts`, `src/infrastructure/weather/MockWeatherProvider.ts`, `fixtures/scenarios/clear.json` | R1, R2 |       |
| T2  | done   | Demo scenarios: `fog-in-valley` and `storm-front` (and the scenarios Q7 adds), registered in the mock, including points without data | `fixtures/scenarios/fog-in-valley.json`, `fixtures/scenarios/storm-front.json`, `src/infrastructure/weather/MockWeatherProvider.ts` | R2, R7 |       |
| T3  | done   | Stations: the `Station` type, the station list `fixtures/stations.json` and `findNearestStation()` — the nearest station within 30 km or none | `src/domain/types.ts`, `fixtures/stations.json`, `src/infrastructure/weather/stations.ts` | R5 |       |
| T4  | done   | External requests: `fetchExternalJson()` with the 5 s timeout and one retry after 500 ms; the three cached request functions (model forecast 15 min, METAR 5 min, TAF 30 min) | `src/infrastructure/fetchExternalJson.ts`, `src/infrastructure/weather/cachedRequests.ts` | R9, R10 |       |
| T5  | done   | Model mapping: one forecast hour to `PointWeather` — the ceiling estimate, the wind at the level nearest the cruise altitude, gusts, the temperature at the cruise altitude, the freezing level, CAPE, the weather code, units, missing values | `src/infrastructure/weather/openMeteoMapping.ts` | R4, R7 |       |
| T6  | done   | `OpenMeteoProvider`: one request for all points with rounded coordinates, the hour nearest the ETA of every point, the Open-Meteo data source entry, `WeatherProviderUnavailableError` when the source does not answer | `src/infrastructure/weather/OpenMeteoProvider.ts` | R1, R3, R8, R9 |       |
| T7  | done   | METAR/TAF reports: the requests for one station and the decoding of a METAR and of the TAF periods (visibility, BKN/OVC ceiling, wind, gusts, phenomena as WMO codes, TEMPO/PROB groups, the raw text, observation and validity times) | `src/infrastructure/weather/aviationWeatherReports.ts` | R6 |       |
| T8  | done   | Merge: `mergeWeather()` — the more restrictive of model and TAF when the TAF covers the ETA, TEMPO/PROB handling, the METAR for A when the departure is within 60 min and the METAR is younger than 60 min; `source`, `raw`, `validTimeUtc`, `ceilingEstimated` | `src/infrastructure/weather/mergeWeather.ts` | R6 |       |
| T9  | done   | `AviationWeatherProvider`: nearest stations for A and B, their METAR and TAF merged into the model result, the METAR/TAF data source entries; no station or a failed source leaves the model-only result | `src/infrastructure/weather/AviationWeatherProvider.ts` | R1, R6, R7 |       |
| T10 | done   | Provider selection: `getWeatherProvider()` — a scenario name or `WEATHER_PROVIDER=mock` gives the mock, otherwise the live provider | `src/infrastructure/weather/getWeatherProvider.ts` | R2, R10 |       |
| TT  | done   | Unit tests — only after `accept <id>`: every `auto` AC (assertion on the observable outcome: URL, text, request, returned value) + a test for every new component/hook/util; test titles start with the `FR-`/`NFR-` id; test files only; evidence from the verbose reporter; full gate                                   | `src/infrastructure/fetchExternalJson.test.ts`, `src/infrastructure/weather/MockWeatherProvider.test.ts`, `src/infrastructure/weather/stations.test.ts`, `src/infrastructure/weather/openMeteoMapping.test.ts`, `src/infrastructure/weather/OpenMeteoProvider.test.ts`, `src/infrastructure/weather/aviationWeatherReports.test.ts`, `src/infrastructure/weather/mergeWeather.test.ts`, `src/infrastructure/weather/AviationWeatherProvider.test.ts`, `src/infrastructure/weather/getWeatherProvider.test.ts` | AC1, AC2, AC3, AC4, AC5, AC6, AC7, AC8, AC9, AC10, AC11, AC12, AC13, AC14, AC15, AC16, AC17, AC18, AC19, AC21 |       |
| TN  | todo   | `to-tests-handoff.md` proposal — only on the developer's request (`handoff <id> <template>`), sections and rules from the named template; not requested by `done <id>` → `dropped` ("handoff not requested")                                                  | `to-tests-handoff.md`          | —      |       |

## Verification

One row per AC from `spec.md` + a `GATE` row. `manual` — a human at acceptance (`accept <id>`); `auto` and `GATE` — the agent in the Tests step, after acceptance.

| Check  | Type   | Evidence / how to check                                                                              | Status  | Checked by |
| ------ | ------ | ---------------------------------------------------------------------------------------------------- | ------- | ---------- |
| AC1    | auto   | src/infrastructure/weather/MockWeatherProvider.test.ts > FR-04, NFR-09 mock weather > FR-04, NFR-09: clear scenario returns 9 points in order with a data source timestamp | pass    | agent (2026-12-01) |
| AC2    | auto   | src/infrastructure/weather/MockWeatherProvider.test.ts > FR-04, NFR-09 mock weather > FR-04, NFR-09: mock serves 3 and 31 points with validTimeUtc at the hour nearest ETA | pass    | agent (2026-12-01) |
| AC3    | auto   | src/infrastructure/weather/MockWeatherProvider.test.ts > FR-04, NFR-09 mock weather > FR-04, NFR-09: clear scenario points sit in Standardowy VFR GO range at 1000 ft | pass    | agent (2026-12-01) |
| AC4    | auto   | src/infrastructure/weather/getWeatherProvider.test.ts > FR-04, NFR-09, NFR-10 provider selection > FR-04, NFR-09, NFR-10: scenario mock, WEATHER_PROVIDER mock default, else Open-Meteo | pass    | agent (2026-12-01) |
| AC5    | auto   | src/infrastructure/weather/OpenMeteoProvider.test.ts > FR-04, NFR-01 Open-Meteo provider > FR-04, NFR-01: one forecast request with nine rounded coordinate pairs and hourly variables | pass    | agent (2026-12-01) |
| AC6    | auto   | src/infrastructure/weather/OpenMeteoProvider.test.ts > FR-04, NFR-01 Open-Meteo provider > FR-04: ETA 08:20Z uses 08:00Z values and ETA 08:40Z uses 09:00Z values | pass    | agent (2026-12-01) |
| AC7    | auto   | src/infrastructure/weather/openMeteoMapping.test.ts > FR-04 Open-Meteo mapping > FR-04: 88% cloud cover with T 3.1°C and Td 0.85°C yields ceiling 900 ft estimated | pass    | agent (2026-12-01) |
| AC8    | auto   | src/infrastructure/weather/openMeteoMapping.test.ts > FR-04 Open-Meteo mapping > FR-04: cruise 1000 ft AGL uses 180 m wind level | pass    | agent (2026-12-01) |
| AC9    | auto   | src/infrastructure/weather/openMeteoMapping.test.ts > FR-04 Open-Meteo mapping > FR-04: model hour maps visibility, freezing level, CAPE, weather code and MODEL source | pass    | agent (2026-12-01) |
| AC10   | auto   | src/infrastructure/weather/stations.test.ts > FR-04 nearest METAR station > FR-04: position at EPWR airport resolves to station EPWR | pass    | agent (2026-12-01) |
| AC11   | auto   | src/infrastructure/weather/mergeWeather.test.ts > FR-04 merge model METAR TAF > FR-04: TAF covering ETA applies more restrictive values and MERGED source with raw TAF | pass    | agent (2026-12-01) |
| AC12   | auto   | src/infrastructure/weather/mergeWeather.test.ts > FR-04 merge model METAR TAF > FR-04: TEMPO visibility is not merged as the base point value | pass    | agent (2026-12-01) |
| AC13   | auto   | src/infrastructure/weather/mergeWeather.test.ts > FR-04 merge model METAR TAF > FR-04: fresh METAR at A within 60 min before departure replaces forecast at point A | pass    | agent (2026-12-01) |
| AC14   | auto   | src/infrastructure/weather/AviationWeatherProvider.test.ts > FR-04, NFR-03 AviationWeather merge > FR-04, NFR-03: METAR/TAF failure keeps model-only points and marks sources unavailable | pass    | agent (2026-12-01) |
| AC15   | auto   | src/infrastructure/weather/AviationWeatherProvider.test.ts > FR-04, NFR-03 AviationWeather merge > FR-04: no station near B skips METAR/TAF fetch and keeps MODEL at B | pass    | agent (2026-12-01) |
| AC16   | auto   | src/infrastructure/weather/OpenMeteoProvider.test.ts > FR-04, NFR-01 Open-Meteo provider > FR-04: missing forecast hour returns point without weather values | pass    | agent (2026-12-01) |
| AC17   | auto   | src/infrastructure/weather/OpenMeteoProvider.test.ts > FR-04, NFR-01 Open-Meteo provider > FR-04: Open-Meteo failure after retry throws WeatherProviderUnavailableError | pass    | agent (2026-12-01) |
| AC18   | auto   | src/infrastructure/fetchExternalJson.test.ts > FR-04 external JSON fetch > FR-04, NFR-01: second attempt after 500 ms succeeds and sends exactly 2 requests | pass    | agent (2026-12-01) |
| AC19   | auto   | src/infrastructure/weather/OpenMeteoProvider.test.ts > FR-04, NFR-01 Open-Meteo provider > FR-04, NFR-01: identical Open-Meteo URL for matching 0.05° cells and forecast hours | pass    | agent (2026-12-01) |
| AC20   | manual | Read `src/infrastructure/weather/cachedRequests.ts`: three functions with the cache directive and the lifetimes 15 min (model), 5 min (METAR), 30 min (TAF) | pass    | agent (2026-12-01) |
| AC21   | auto   | src/infrastructure/weather/AviationWeatherProvider.test.ts > FR-04, NFR-03 AviationWeather merge > FR-04: merged TAF at A lists Open-Meteo and TAF sources with fetch timestamps | pass    | agent (2026-12-01) |
| AC22   | manual | Run the `git grep` command of AC22: no output; no file under `src/infrastructure/` starts with `'use client'` | pass    | agent (2026-12-01) |
| GATE   | auto   | Full gate (`npm run gate`) — run by the agent in the Tests step                                      | pass    | agent (2026-12-01) |

## Notes / Decisions

Non-obvious decisions, deviations from the defaults, reasons for `dropped`/`fail`, T0 results, changed assertions of existing tests. Cross-cutting findings (candidates for an ADR or for a rule in the agent guidelines) are marked `→ promote`. Review comments: one task "Review fixes — round k" per round (the checklist here, under a dated `T<n>` entry).

- 2026-12-01 — Spec 3 of 7 for HeliRoute (F1–F7 of `PROJECT-SPEC.md` §12), drafted in the order of implementation: it builds on the types of `2026-12-01-124657-route-geometry` (F1) and `2026-12-01-124701-rule-engine` (F2), and `2026-12-01-124709-assessment-api` (F4) calls `getWeatherProvider()`, `findNearestStation()` and catches `WeatherProviderUnavailableError`.
- 2026-12-01 — The mock comes first (T1–T2), the live providers after it (T4–T9), the selection last (T10) — the order of `PROJECT-SPEC.md` §12 F3. Ten slices is the upper limit of one spec: if the open questions add scope, the split is "mock, scenarios, stations, selection" and "live providers, merge, cache".
- 2026-12-01 — The live APIs and the reuse of a cached response cannot be checked here, because nothing in this spec runs inside the Next.js server — both are manual ACs of F4 (`spec.md` → Out of scope).
- 2026-12-01 — T0: `<TARGET>` origin/main; reference implementation `src/domain/geometry/` (named exports, `@/domain/types`); ADRs read ADR-0003, ADR-0006, ADR-0008, ADR-0011, ADR-0014, ADR-0018; `PROJECT-SPEC.md` §4 FR-04, §5 steps 2–4, §6 tree, §7 contracts, §8 sources/cache/demo, §9 NFR-01/03/09/10, §10 states 5–6, §12 F3; design boards —; stack End check inputs —; P1–P4 resolved; live API samples recorded from Open-Meteo and AviationWeather.gov (T0).
- 2026-12-01 — ADR-0018 Q12: `'use cache'` + `fetchExternalJson` + constructor-injected fetch fakes in providers (no `cacheLife()` in unit tests); POST handler behaviour remains for F4.
- 2026-12-01 — End check: clean (typecheck, `test:related` on changed domain + infrastructure).
- 2026-12-01 — TT: demo accept (post-accept flow); 9 test files under `src/infrastructure/`; `npm run gate` clean on 2026-12-01.
- 2026-12-01 — Code audit (mode code): [Implement F3 weather-providers](48681304-d10c-49bd-a475-1e7974317900); wpis run 2 w `audit.md`; TT odłożone do `accept`.
- 2026-12-01 — TT: [F3 weather tests TT](8e66472b-9066-4bdd-a02a-411dc79693b6) — 35 testów infra, gate pass; demo `accept` na `kontynuuj`; spec **Done**.

---
id: 2026-12-01-124657-route-geometry
title: F1 Route geometry
status: Done
owner: Krzysztof Drozdowski
ticket:
created: 2026-12-01
approved: 2026-12-01
---

> **Files:** [tasks.md](./tasks.md) · [to-tests-handoff.md](./to-tests-handoff.md) _(only on the developer's request — `handoff <id> <template>`)_ · **Statuses:** [Status tables](../../sdd/03-status-model.md) · **Process:** [SDD process](../../sdd/README.md)

# F1 Route geometry

## Summary

A pure-TypeScript geometry module in `src/domain/geometry/` that turns the points A and B and the flight parameters into the great-circle route: distance, true course, no-wind flight time and the sample points with their ETA. It is the first of seven specs (F1–F7 of `PROJECT-SPEC.md` §12); the rule engine, the API and the UI are built on it.

## Motivation

The weather is assessed along the whole route, for the moment the pilot is over each place (`PROJECT-SPEC.md` §1; story 3 of §3) — every later feature needs the sample points and their ETA first. Feature F1 of `PROJECT-SPEC.md` §12; no ticket.

## Requirements

Observable behaviour only, no implementation. Every requirement is testable and ends with the `FR-` / `NFR-` ids of [PROJECT-SPEC.md](../../../PROJECT-SPEC.md) it delivers, in parentheses; one that no id covers is new scope and needs a `Q#`.

- R1. For two points A and B and a cruise speed the system returns the great-circle distance in km and in NM, the true course in degrees and the no-wind flight time in minutes. (FR-03)
- R2. The system samples the route every 10 km from A and adds A and B: the points are ordered from A and each has its index, its coordinates on the great circle and its distance from A; a route always has at least 3 points. (FR-03)
- R3. Every sample point has an ETA in UTC equal to the departure time + its distance from A / the cruise speed. (FR-03)
- R4. The geometry is pure TypeScript in `src/domain/` that imports nothing from React or Next.js, and its unit tests cover at least 90% of it. (NFR-09, NFR-11)

## Out of scope

- Validation of the inputs (distance < 1 km or > 300 km, the speed range, the departure time) — FR-01/FR-02: the Zod schemas come with `2026-12-01-124709-assessment-api` (F4), the form with `2026-12-01-124712-planner-ui` (F5). The geometry functions assume valid inputs.
- Weather, rules, the status of a point, of a segment and of the route — `2026-12-01-124701-rule-engine` (F2) and `2026-12-01-124706-weather-providers` (F3). A segment here is only the pair of two consecutive sample points.
- Rounding and formatting of distance, course and time for display (NFR-07) — the UI specs F5/F6; the functions return unrounded numbers.
- Drawing the route on the map — F5/F6.
- The types of §7 this module does not use (`Waypoint`, `RouteRequest`, `PointWeather`, …) — each is added by the spec that first uses it.
- Wind-corrected ETA, intermediate waypoints, terrain — after the MVP (`PROJECT-SPEC.md` §1, §11).

## Technical notes

Constraints and touch points, not a design. Refer to decisions in ADRs and to the area rules — do not make them again here.

- ADRs: ADR-0003, ADR-0006, ADR-0008, ADR-0014.
- Product documentation: §12 F1; FR-03 (§4); §5 algorithm step 1; §6 directory tree (`domain/geometry/`: greatCircle, sampleRoute, eta); §7 types `LatLon`, `FlightParams`, `SamplePoint` and the fields `distanceKm`, `distanceNm`, `trueCourseDeg`, `flightTimeMin` of `RouteAssessment`; §2 glossary (punkt próbkowania, odcinek); NFR-09, NFR-11 (§9); §12 risk "próbkowanie co 10 km" (configurable step).
- Design: — (no UI). Board 1 "Planer" shows the values this module produces for EPWR → EPJG (`.design/board-1.html:148-165`) — used only as a cross-check in Q2 and Q3.
- Affected areas: `src/domain/types.ts` (new), `src/domain/geometry/greatCircle.ts`, `src/domain/geometry/sampleRoute.ts`, `src/domain/geometry/eta.ts` (new).
- Reference implementation: none — `src/domain/` does not exist yet. This spec sets the pattern the later domain specs copy: one named, pure, exported function per file, types imported from `@/domain/types`, the test next to the file.
- Reuse: nothing in the repo. All spherical maths comes from `@turf/turf` (ADR-0014) — no hand-written haversine or bearing formula.
- APIs: `distance(from, to, { units: 'kilometers' })` for the route length; `bearing(start, end)` + `bearingToAzimuth(bearing)` for the course in 0–360°; `along(lineString([A, B]), km, { units: 'kilometers' })` for the point on the great circle at a distance from A; `point` / `lineString` to build the inputs — all from `@turf/turf` (positions are `[lon, lat]`, the contract is `{ lat, lon }`). km → NM: `convertLength(km, 'kilometers', 'nauticalmiles')` from `@turf/turf`, not a hand-written factor. turf's `greatCircle()` is not used: it returns a 100-vertex line for drawing, while `along()` on the two-vertex line A–B gives the point at an exact distance on the same great circle. ETA: `new Date(departureTimeUtc).getTime()` + milliseconds, `Date.prototype.toISOString()`.
- Routes & URL state: —
- Data & contracts: `src/domain/types.ts` gets `LatLon`, `FlightParams` and `SamplePoint` exactly as in §7. The route summary is returned as an object with the §7 field names `distanceKm`, `distanceNm`, `trueCourseDeg`, `flightTimeMin` (a local return type of `greatCircle.ts`, not a new contract). The sampling step is the exported constant `SAMPLE_STEP_KM = 10` in `sampleRoute.ts`. No I/O, no cache.
- Texts: —
- Styling: —
- Deviations from guidelines: —

## Prerequisites

Conditions that must hold before implementation: missing dependencies, code that diverges from an accepted ADR without a State entry, an ADR awaiting the developer's acceptance (`P#. ADR-NNNN proposed — accept? — open`), decisions needed. None = write "—".
Every item ends with a state: `open` · `resolved: <decision> (YYYY-MM-DD)` · `→ T<n>` (turned into a task with the user's consent).

—

## Acceptance criteria

Every AC points to its requirement(s) and the way it is verified: `[auto]` — a unit test written after the solution is accepted, `[manual]` — a scenario checked by a person at acceptance. Every AC describes an observable outcome (the address the user lands on, the text shown, the request sent), not an internal function call; it names no test files or titles. Results are recorded in `tasks.md` → Verification, not here.

- AC1 (R1) [auto] — Given A = 50.0° N, 19.0° E, B = 51.0° N, 19.0° E and a cruise speed of 100 kt, when the route is computed, then `distanceKm` is 111.2 (±0.1), `distanceNm` is 60.0 (±0.1), `trueCourseDeg` is 0 and `flightTimeMin` is 36.0 (±0.1).
- AC2 (R1) [auto] — Given the same two points swapped (B due south of A), when the route is computed, then `trueCourseDeg` is 180; given A = 52.0° N, 21.0° E and B = 52.0° N, 20.0° E, then `trueCourseDeg` is 270.4 (±0.1) — the course is always a value in 0 ≤ course < 360 (the definition of the course follows Q2).
- AC3 (R2) [auto] — Given a route of 95 km, when it is sampled, then there are 11 points (A, 9 intermediate, B) and 10 segments: the indices are 0–10, the distances from A are 0, 10, …, 90 and 95 km, the first point has A's coordinates and the last has B's.
- AC4 (R2) [auto] — Given a sampled route, when an intermediate point is checked, then its distance from A plus its distance to B equals the route distance (±0.01 km) — the point lies on the great circle A→B.
- AC5 (R2) [auto] — Given a route of 6 km (shorter than the 10 km step), when it is sampled, then there are 3 points: A, one intermediate point and B (which intermediate point follows Q1).
- AC6 (R3) [auto] — Given the departure time `2026-12-02T07:30:00.000Z` and 100 kt, when the ETA is computed for a point 0 km and for a point 92.6 km (50 NM) from A, then the results are `2026-12-02T07:30:00.000Z` and `2026-12-02T08:00:00.000Z`; and in a sampled route the ETA of point A equals the departure time and the ETA of point B equals the departure time + `flightTimeMin`.
- AC7 (R4) [manual] — Scenario: run `npm run lint:files -- src/domain/types.ts src/domain/geometry/greatCircle.ts src/domain/geometry/sampleRoute.ts src/domain/geometry/eta.ts` → no errors; none of the four files imports from `react`, `react-dom` or `next`.
- AC8 (R4) [auto] — Given the unit tests of the module, when the full test run with coverage finishes, then the statements, branches, functions and lines of `src/domain/geometry/` are each covered in at least 90%.

## Open questions

All must be resolved before `Approved`. Do not delete — mark: `Q1. ~~question~~ → answer (YYYY-MM-DD)`.

- Q1. ~~FR-03 says "punkty próbkowania co 10 km plus A i B; minimum 3 punkty", but a route of 1–10 km has only A and B. Which point is the third one?~~ → the midpoint of the route (AC5 then reads "the midpoint, 3 km from A"). (2026-12-01)
- Q2. ~~`trueCourseDeg` (§7) is one number, but the course along a great circle changes on the way. Is it the initial great-circle bearing at A, as a value in 0 ≤ course < 360 (proposal; AC2 assumes it)? Board 1 labels the value "stały, bez wiatru" (`.design/board-1.html:155`), board 2 "ortodroma" (`.design/board-2.html:136`) — the labels are settled in F5/F6, the number here.~~ → initial great-circle bearing at A, value in 0 ≤ course < 360 (2026-12-01)
- Q3. ~~FR-03 adds B after the last 10 km point however close it is. EPWR → EPJG is 80.25 km on the sphere, so the rule gives 10 points and 9 segments (the last one 0.25 km long), while board 1 shows "9" points, "co 10 km, 8 odcinków" for "80 km" (`.design/board-1.html:149,164-165`). Is FR-03 applied literally (proposal — the board's count is illustrative), or is a 10 km point closer to B than some distance dropped — and if so, which distance?~~ → apply FR-03 literally; the board's point/segment count is illustrative (2026-12-01)

## Changelog

Empty until `Approved`. Afterwards every change to the body of this file: `YYYY-MM-DD — <what changed> — <why> — consent: <user>`.

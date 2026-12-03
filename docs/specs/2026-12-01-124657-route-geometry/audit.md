---
spec: ./spec.md
last_run: 2026-12-01
---

> **Spec:** [spec.md](./spec.md) · **Tasks:** [tasks.md](./tasks.md) · **Skill:** [`spec-audit`](../../../.cursor/skills/spec-audit/SKILL.md)

Audit archive (`spec-audit`) — never an input to implementation or Verification. Findings go to `spec.md` (`P#`/`Q#`/Technical notes), to `tasks.md` (Notes / Decisions, fix tasks from the code audit) or to ADRs (with the developer's consent); this file only records them.

# Audit — 2026-12-01-124657-route-geometry

## Runs

One row per run, newest at the bottom.

| Run | Date       | Mode        | Trigger                                     |
| --- | ---------- | ----------- | ------------------------------------------- |
| 1   | 2026-12-01 | plan        | spec-new                                    |

## Sketch

The sketch from the last `plan` run — a separate block per task. It is not a contract. Every step names a concrete API (a repo symbol or a library API); "redirect" or "store utilities" without a name is not a step.

### T1 — Route summary (`greatCircle()`)

- Files: `src/domain/types.ts` (new: `LatLon`, `FlightParams`, `SamplePoint` as in `PROJECT-SPEC.md` §7), `src/domain/geometry/greatCircle.ts` (new).
- Steps:
  - `{ lat, lon }` → turf position → `point([lon, lat])` (`@turf/turf`).
  - distance in km → `distance(from, to, { units: 'kilometers' })`.
  - distance in NM → `convertLength(km, 'kilometers', 'nauticalmiles')`.
  - true course 0–360° → `bearingToAzimuth(bearing(from, to))`.
  - no-wind flight time → `distanceNm / cruiseSpeedKt * 60` (plain arithmetic, no I/O).
- Context: —
- Cross-cutting artifacts: `src/domain/types.ts` is created here and extended by every later spec.

### T2 — ETA (`eta()`)

- Files: `src/domain/geometry/eta.ts` (new).
- Steps:
  - distance from A in NM → `convertLength(km, 'kilometers', 'nauticalmiles')`.
  - ETA → `new Date(departureTimeUtc).getTime()` + `distanceNm / cruiseSpeedKt * 3_600_000` → `new Date(ms).toISOString()`.
- Context: —
- Cross-cutting artifacts: —

### T3 — Sampling (`sampleRoute()`)

- Files: `src/domain/geometry/sampleRoute.ts` (new, exports `SAMPLE_STEP_KM`).
- Steps:
  - route length → `distance(from, to, { units: 'kilometers' })`.
  - the point at `d` km from A on the great circle → `along(lineString([[lonA, latA], [lonB, latB]]), d, { units: 'kilometers' })` for `d = SAMPLE_STEP_KM, 2 × SAMPLE_STEP_KM, …` below the route length; A and B are taken from the inputs, not recomputed.
  - the third point of a route shorter than the step → `along(…, length / 2, …)` (pending Q1).
  - `etaUtc` of every point → `eta()` from T2.
- Context: —
- Cross-cutting artifacts: —

## Findings

| A#  | Check                                     | Item        | Evidence                                    | Outcome                    |
| --- | ----------------------------------------- | ----------- | ------------------------------------------- | -------------------------- |
| A1  | Library-native | T1, T2 | Technical notes → APIs said "NM = km / 1.852" (a hand-written factor); `@turf/helpers@7.4.0` has `convertLength(length, originalUnit, finalUnit)` — `node_modules/@turf/helpers/dist/esm/index.d.ts:455`, re-exported by `@turf/turf`; ADR-0014 Consequences ("hand-written only when the library does not provide it") | → Technical notes (shown 2026-12-01) |
| A2  | Library-native | T3 | turf has `greatCircle(start, end, { npoints })` (`node_modules/@turf/great-circle/dist/esm/index.d.ts:27`), but it returns a 100-vertex line for drawing; the sample points need a point at an exact distance — `along(line, distance, { units })` (`node_modules/@turf/along/dist/esm/index.d.ts:22`) on the two-vertex line A–B follows the same great circle (it steps with `bearing` + `destination`, `node_modules/@turf/along/dist/esm/index.js:15-22`) | → Technical notes (shown 2026-12-01) |

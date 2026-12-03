---
spec: ./spec.md
last_run: 2026-12-01
---

> **Spec:** [spec.md](./spec.md) · **Tasks:** [tasks.md](./tasks.md) · **Skill:** [`spec-audit`](../../../.cursor/skills/spec-audit/SKILL.md)

Audit archive (`spec-audit`) — never an input to implementation or Verification. Findings go to `spec.md` (`P#`/`Q#`/Technical notes), to `tasks.md` (Notes / Decisions, fix tasks from the code audit) or to ADRs (with the developer's consent); this file only records them.

# Audit — 2026-12-01-124701-rule-engine

## Runs

One row per run, newest at the bottom.

| Run | Date       | Mode        | Trigger                                     |
| --- | ---------- | ----------- | ------------------------------------------- |
| 1   | 2026-12-01 | plan        | spec-new                                    |
| 2   | 2026-12-01 | code        | spec-implement                              |

## Sketch

The sketch from the last `plan` run — a separate block per task. It is not a contract. Every step names a concrete API (a repo symbol or a library API); "redirect" or "store utilities" without a name is not a step.

### T1 — Contracts and built-in profiles

- Files: `src/domain/types.ts` (extended: `Status`, `RuleId`, `RuleResult`, `PointWeather`, `PointAssessment`, `SegmentAssessment`, `MinimaProfile`), `src/domain/profiles.ts` (new), `src/shared/texts.ts` (new).
- Steps:
  - the types → written as in `PROJECT-SPEC.md` §5 and §7; `RuleId` = the union of the ten ids of the §5 table.
  - the built-in profiles → two `MinimaProfile` constants exported from `profiles.ts` as one list; `name` read from `texts` (`import { texts } from '@/shared/texts'`).
  - the profile names → the keys of the `texts` object in `src/shared/texts.ts`.
- Context: the domain gets the texts by importing the `texts` object from `@/shared/texts` (alias of ADR-0006); `texts.ts` itself imports nothing.
- Cross-cutting artifacts: `src/shared/texts.ts` is created here and extended by every later spec; `src/domain/types.ts` comes from F1.

### T2 — Rules R-VIS, R-CEIL, R-CEIL-ALT

- Files: `src/domain/rules/visibility.ts`, `ceiling.ts`, `ceilingAltitude.ts`, `index.ts` (new), `src/shared/texts.ts`.
- Steps:
  - each rule → one exported function `(wx: PointWeather, profile: MinimaProfile, flight: FlightParams) => RuleResult`; no I/O.
  - thresholds → `profile.thresholds['R-VIS']`, `['R-CEIL']`, `['R-CEIL-ALT']` (`noGo`, `marginal`); R-CEIL-ALT adds `marginal` to `flight.cruiseAltitudeFtAgl`, its NO-GO limit is `flight.cruiseAltitudeFtAgl`.
  - comparison → the strict operators `<` in the rule (a value equal to the threshold falls to the milder status); `ceilingFtAgl === 'NONE'` → `GO`; `null` → `UNKNOWN` (Q2).
  - message → the rule's function in `texts` (value, threshold, status).
  - rule list → `index.ts` exports the rules as one array in the order of the §5 table.
- Context: —
- Cross-cutting artifacts: the keys of the three rules in `texts`.

### T3 — Rules R-WIND, R-GUST, R-GUST-SPREAD

- Files: `src/domain/rules/wind.ts`, `gust.ts`, `gustSpread.ts`, `index.ts`, `src/shared/texts.ts`.
- Steps:
  - inputs → `wx.windSpeedKt`, `wx.windGustKt`; the spread is `windGustKt − windSpeedKt` (both needed, else `UNKNOWN`, Q2).
  - comparison → the strict operator `>` against `profile.thresholds[…].noGo` / `.marginal`; a threshold the profile leaves out is not applied (R-GUST-SPREAD has no `noGo`).
  - message → the rule's function in `texts`.
- Context: —
- Cross-cutting artifacts: the keys of the three rules in `texts`; three entries in `rules/index.ts`.

### T4 — Rules R-TS, R-ICE, R-FZRA

- Files: `src/domain/rules/thunderstorm.ts`, `icing.ts`, `freezingPrecipitation.ts`, `index.ts`, `src/shared/texts.ts`.
- Steps:
  - R-TS → `wx.weatherCode` in 95–99 → `NO_GO`; `wx.capeJkg > noGo` → `NO_GO`; `> marginal` → `MARGINAL` (Q4: the weather code only).
  - R-ICE → `wx.tempAtCruiseC <= 2` and (precipitation by `wx.weatherCode` or `wx.ceilingFtAgl` a number `<= flight.cruiseAltitudeFtAgl`) → `NO_GO`; `wx.freezingLevelFtAmsl < flight.cruiseAltitudeFtAgl + marginal` → `MARGINAL` (Q3).
  - R-FZRA → `wx.weatherCode` in 56, 57, 66, 67 → `NO_GO`; never `MARGINAL`.
  - a rule with several conditions → checked in the order of Q2 inside the rule: a NO-GO condition that holds → `NO_GO`; else a MARGINAL condition that holds → `MARGINAL`; else any needed value `null` → `UNKNOWN`; else `GO`. No call to `worst()` — `assess.ts` imports the rules, so the rules do not import `assess.ts`.
  - message → the rule's function in `texts`.
- Context: —
- Cross-cutting artifacts: the keys of the three rules in `texts`; three entries in `rules/index.ts`.

### T5 — Rule R-DAYLIGHT with `sunTimes()`

- Files: `src/domain/rules/daylight.ts`, `index.ts`, `src/shared/texts.ts`.
- Steps:
  - the rule → `wx.isDay === false` → `MARGINAL`, else `GO` (Q5).
  - sun times → `getTimes(new Date(timeUtc), point.lat, point.lon)` from `suncalc` → `sunrise`, `sunset` (`Date | null`), `alwaysUp`, `alwaysDown`; `isDay` = `sunrise <= time <= sunset`, polar day → day, polar night → night; the dates returned as ISO strings with `Date.prototype.toISOString()`.
  - message → the rule's function in `texts`.
- Context: —
- Cross-cutting artifacts: the keys of R-DAYLIGHT in `texts`; one entry in `rules/index.ts`. `sunTimes()` is called by the providers of F3 to fill `PointWeather.isDay` (Q5).

### T6 — Point evaluation (`evaluatePoint()`, `worst()`)

- Files: `src/domain/assess.ts` (new).
- Steps:
  - `evaluatePoint(wx, profile, flight)` → maps the rule list of `@/domain/rules` (`rules.map(rule => rule(wx, profile, flight))`) — ten results in the §5 order.
  - `worst(statuses)` → the highest status in the order `NO_GO > MARGINAL > UNKNOWN > GO` (Q2), by a rank lookup and `Math.max`.
- Context: —
- Cross-cutting artifacts: —

### T7 — Route aggregation (`aggregate()`, `sortReasons()`)

- Files: `src/domain/assess.ts`.
- Steps:
  - points → for every `{ point, weather }`: `rules = evaluatePoint(weather, profile, flight)`, `status = worst(rules.map(r => r.status))` → `PointAssessment`.
  - segments → for every pair of consecutive points: `{ fromIndex, toIndex, status: worst([a.status, b.status]) }`.
  - verdict → `worst()` of the segment statuses, `UNKNOWN` mapped to `MARGINAL` (§5 step 7).
  - reasons → `sortReasons(points)`: every rule result that is not `GO`, with `pointIndex` set (Q1), sorted with `Array.prototype.sort` (stable) by the status rank, then by `point.distanceFromStartKm`; equal keys keep the rule order of the point.
- Context: —
- Cross-cutting artifacts: `aggregate()` is the call of the endpoint (F4) and of the local recalculation (F7).

## Findings

| A#  | Check                                     | Item        | Evidence                                    | Outcome                    |
| --- | ----------------------------------------- | ----------- | ------------------------------------------- | -------------------------- |
| A1  | ADR | T1–T5 `src/shared/texts.ts` | `PROJECT-SPEC.md` §5 (`RuleResult.message` — "gotowy tekst dla UI") and ADR-0015 Decision (every rule message in `src/shared/texts.ts`) make `src/domain/` import `@/shared/texts`; the guard of ADR-0008 covers `src/domain/**` only (`eslint.config.mjs:10`), so a React or Next.js import added to `texts.ts` later would reach the domain unreported | → Technical notes (shown 2026-12-01) |
| A2  | Product documentation | T7 `RuleResult.pointIndex` | `PROJECT-SPEC.md` §5 `RuleResult` and §7 `reasons: RuleResult[]` hold no reference to the point; the sketch sets `pointIndex` on the reasons — a deliberate difference | → Q1 |
| A3  | Product documentation | T5 R-DAYLIGHT | `PROJECT-SPEC.md` §8 (row "Wschód i zachód słońca": `suncalc` for R-DAYLIGHT) and ADR-0014 Decision, against the rule reading `PointWeather.isDay` (§7) because `evaluatePoint` (§5) has no position and no time | → Q5 |
| A4  | Library-native | T5 `sunTimes()` | `suncalc@2.1.4`: `SunTimes` is `Record<SunTimeName, Date \| null>` with `alwaysUp?` / `alwaysDown?` (`node_modules/suncalc/index.d.ts:24-32`) — `sunrise` and `sunset` can be `null`; `getTimes` works "for the local solar day containing `date`" (`node_modules/suncalc/index.d.ts:37-42`), so `sunrise <= time <= sunset` holds for any UTC instant without the `utcOffset` argument | → Technical notes (shown 2026-12-01) |
| A5  | Product documentation | T7 segment status | board 5, incomplete-data card: 2 "Brak danych" segments and 6 "Można lecieć" for the two neighbouring points 40 and 50 km without data (`.design/board-5.html:270,297-307`); `PROJECT-SPEC.md` §5 step 6 (the worse of the two ends) gives 3 such segments | → Q2 |
| A6  | Product documentation | T7 `sortReasons()` | `PROJECT-SPEC.md` §5 step 8 gives no order for two reasons of one status at one point; board 2 lists them in the order of the §5 table — at 80 km "Widzialność", "Pułap chmur (szac.)", "Separacja od chmur" (`.design/board-2.html:227-273`) — the spec's Technical notes did not state it | → Technical notes (shown 2026-12-01) |
| A7  | Product documentation | T2 R-CEIL message | board 2 marks an estimated ceiling in the reason row — "Pułap chmur (szac.)" (`.design/board-2.html:246,288`) — while the example of `PROJECT-SPEC.md` §10 („Pułap 700 ft …, próg 1500 ft”) and the proposed message do not | → Q1 |

---
spec: ./spec.md
last_run: 2026-12-01
---

> **Spec:** [spec.md](./spec.md) · **Tasks:** [tasks.md](./tasks.md) · **Skill:** [`spec-audit`](../../../.cursor/skills/spec-audit/SKILL.md)

Audit archive (`spec-audit`) — never an input to implementation or Verification. Findings go to `spec.md` (`P#`/`Q#`/Technical notes), to `tasks.md` (Notes / Decisions, fix tasks from the code audit) or to ADRs (with the developer's consent); this file only records them.

# Audit — 2026-12-01-124716-result-view

## Runs

One row per run, newest at the bottom.

| Run | Date       | Mode        | Trigger                                     |
| --- | ---------- | ----------- | ------------------------------------------- |
| 1   | 2026-12-01 | plan        | spec-new                                    |

## Sketch

The sketch from the last `plan` run — a separate block per task. It is not a contract. Every step names a concrete API (a repo symbol or a library API); "redirect" or "store utilities" without a name is not a step.

### T1 — Status and source primitives

- Files: `src/shared/StatusBadge.tsx` (new: `StatusIcon`, `StatusBadge`), `src/shared/SourceBadge.tsx` (new), the formatting module of `src/shared/` (from F5, extended), `src/shared/texts.ts`, `src/app/globals.css`, `src/shared/ui/badge.tsx`, `src/shared/ui/tooltip.tsx` (added with the shadcn CLI if absent).
- Steps:
  - status → colour, icon, label → a lookup keyed by `Status` (F2): the theme utility class of the status colour (F5), the icon of the icon set chosen in F5's shadcn/ui set-up that matches board 5 (`.design/board-5.html:649-701`), the label from `src/shared/texts.ts`; icon-only use → the label as `aria-label` with `role="img"` (as `.design/board-3.html:76`).
  - badge shell → shadcn/ui `Badge` (P2).
  - source variant → `SourceBadge` with the variant `MODEL | METAR | TAF | ESTIMATED | NONE`; the optional description (validity time) → shadcn/ui `Tooltip` (pending Q15).
  - numbers → `Intl.NumberFormat('pl-PL', { maximumFractionDigits, useGrouping: false })`; times → `Intl.DateTimeFormat('pl-PL', { timeZone, hour: '2-digit', minute: '2-digit' })` on a `Date` rounded to the minute, the `Z` twin with `timeZone: 'UTC'`; dates → `Intl.DateTimeFormat('pl-PL', { weekday: 'short', day: 'numeric', month: 'numeric', timeZone })`.
- Context: the formatting functions are pure and take the time zone and the time format as arguments; the components read the time format from the time-format switch of F5 and pass it in.
- Cross-cutting artifacts: `src/shared/texts.ts` (source badge labels and descriptions); new theme variables for the `SourceBadge` colours in `src/app/globals.css`.

### T2 — Result panel with the verdict card

- Files: `src/features/result/ResultPanel.tsx`, `src/features/result/VerdictCard.tsx`, `src/features/result/SegmentsBar.tsx` (new); the planner shell in `src/features/planner/` (changed).
- Steps:
  - read the assessment → `useQuery` (`@tanstack/react-query`) with the query options of the assessment query of F5 in the planner shell; `data` is passed to `ResultPanel` as a prop — no `useState` copy.
  - show the panel instead of the form → the planner shell's existing switch between the form, loading and error (F5), extended with the success case.
  - „Edytuj trasę" → shadcn/ui `Button` calling the shell's "back to the form" action (the one of „Wróć do formularza").
  - heading and subline → `request.from.label`, `request.to.label`, `icao`, `request.flight`, formatted by the formatting module.
  - verdict → `StatusIcon` + label for `assessment.verdict`; „Niepełne dane" when any `points[i].status` is `UNKNOWN`.
  - the four values → `distanceKm`, `distanceNm`, `flightTimeMin`, `trueCourseDeg`, the `etaUtc` of the last point.
  - bar and counters → `SegmentsBar` over `assessment.segments` (one flex item per segment, the status colour, the dashed border for `UNKNOWN`), the counters by counting `segments` per status.
  - summary sentence → a template from `src/shared/texts.ts` (pending Q1).
- Context: —
- Cross-cutting artifacts: `src/shared/texts.ts` (verdict card, header).

### T3 — Segment drawer

- Files: `src/features/result/SegmentDrawer.tsx` (new), the planner shell in `src/features/planner/` (changed), `src/shared/ui/sheet.tsx`, `src/shared/ui/table.tsx` (shadcn CLI).
- Steps:
  - selected segment → `useState<number | null>` in the planner shell; `SegmentDrawer` gets `segmentIndex`, `onSegmentChange`, `onClose`.
  - open / close → shadcn/ui `Sheet` on the right, `open={segmentIndex !== null}`, closing calls `onClose` (P2).
  - header → `segments[i]`, the `point.distanceFromStartKm` and `point.etaUtc` of `points[fromIndex]` and `points[toIndex]`.
  - explanation → the fixed sentence + the end whose status equals the segment status + its first reason (pending Q2).
  - table → for every rule id of the profile: the `RuleResult` of both points from `points[i].rules` (value + unit, `StatusIcon` with `aria-label`), the thresholds from `MinimaProfile.thresholds[ruleId]` of the built-in profile in `src/domain/profiles.ts` and `request.flight.cruiseAltitudeFtAgl`; shadcn/ui `Table`.
  - previous / next → `onSegmentChange(i ∓ 1)`; first and last pending Q14.
- Context: —
- Cross-cutting artifacts: `src/shared/texts.ts` (drawer texts, the rule names and sub-labels of board 3).

### T4 — Reasons

- Files: `src/features/result/ReasonList.tsx` (new), `src/features/result/ResultPanel.tsx` (changed).
- Steps:
  - rows → `assessment.reasons` in the returned order; the first 3 or all → `useState<boolean>` in `ReasonList`, shadcn/ui `Button` with `aria-expanded`.
  - a row → `StatusIcon`, the rule name by `ruleId`, `value` + `unit`, the threshold line, the point's kilometre and ETA (the point of a reason pending Q1 of spec `2026-12-01-124701-rule-engine`; the texts pending Q2).
  - click → a `button` element calling `onSelectSegment(index)` (which segment: Q3) → the selected-segment state of the shell.
- Context: —
- Cross-cutting artifacts: `src/shared/texts.ts` (reason texts, the rule names of board 2).

### T5 — Data sources

- Files: `src/features/result/DataSources.tsx` (new), `src/features/result/ResultPanel.tsx` (changed).
- Steps:
  - rows → `assessment.dataSources` (`name`, `fetchedAtUtc`) with `SourceBadge`.
  - raw METAR/TAF → `points[0].weather.raw` and `points[last].weather.raw` in a `<pre>` with the monospace family.
  - model-only statement for A or B → from the contract once Q6 is answered.
  - „Szacowane" row → shown when any `points[i].weather.ceilingEstimated` is true.
- Context: —
- Cross-cutting artifacts: `src/shared/texts.ts` („Źródła danych" texts).

### T6 — Map

- Files: `src/features/result/RouteResultLayer.tsx`, `src/features/result/RouteLegend.tsx` (new); `RouteMap` and the planner shell in `src/features/planner/` (changed).
- Steps:
  - load without SSR → `dynamic(() => import('@/features/result/RouteResultLayer'), { ssr: false })` (`next/dynamic`) in the planner shell (a Client Component); rendered as a child of `RouteMap` (P3).
  - segment → `Polyline` (`react-leaflet`) with `positions` of its two points, `pathOptions={{ color: 'var(--…)', weight, dashArray }}` by status, `eventHandlers={{ click: () => onSelectSegment(i) }}`.
  - status icon of a segment that is not GO → `Tooltip` (`permanent`, `direction="center"`) as a child of the `Polyline`, with `StatusIcon` inside.
  - sample point → `CircleMarker` with the status colour, `eventHandlers={{ mouseover, mouseout }}` → `onActivePointChange`.
  - active point → `useState<number | null>` in the planner shell; a second `CircleMarker` (ring) with a `Tooltip` (`permanent`) at the active point.
  - legend, hint, text description → `RouteLegend` and plain elements over the map, outside Leaflet.
- Context: `RouteResultLayer` is rendered inside the `MapContainer` of `RouteMap`, so the react-leaflet components get the map from its context; it needs no `useMap` call.
- Cross-cutting artifacts: `src/shared/texts.ts` (map texts).

### T7 — Route profile

- Files: `src/features/result/RouteProfileChart.tsx` (new), the planner shell in `src/features/planner/` (changed).
- Steps:
  - data → one array from `assessment.points`: `distanceFromStartKm`, ceiling (`'NONE'` and missing → `null`), `visibilityM`, `windGustKt`, `status`.
  - charts → three `LineChart` (`recharts`) with the same `syncId`, each with `XAxis` (`type="number"`, `dataKey`, `domain={[0, distanceKm]}`, `ticks`), `YAxis` (`domain`), `CartesianGrid`, `Line` (`dot` coloured by status, `isAnimationActive={false}`), inside `ResponsiveContainer`.
  - thresholds and cruise altitude → `ReferenceLine` (`y`, `stroke`, `strokeDasharray`, `label`, `ifOverflow="extendDomain"`), the values from the profile (R-CEIL, R-VIS, R-GUST) and `cruiseAltitudeFtAgl`.
  - „brak BKN/OVC" → `ReferenceLine` (`segment`) between the neighbouring points and `ReferenceDot` (`x`, `y`, `label`).
  - vertical line → `Tooltip` (`cursor`, `content` that renders nothing).
  - pointing → the chart's `onMouseMove` (`activeTooltipIndex`) and `onMouseLeave` → `onActivePointChange`; an active point from outside → `ReferenceLine` (`x`).
  - readout → plain elements with `aria-live="polite"` for `points[activeIndex]`.
  - strip → `SegmentsBar` (T2).
- Context: —
- Cross-cutting artifacts: `src/shared/texts.ts` (chart texts).

### T8 — Points table

- Files: `src/features/result/PointsTable.tsx` (new), the planner shell in `src/features/planner/` (changed), `src/shared/ui/table.tsx`.
- Steps:
  - rows → `assessment.points` in route order, shadcn/ui `Table` inside a container with `overflow-x-auto`.
  - cells → the formatting module; `SourceBadge` from `weather.source` and `ceilingEstimated` (Q5); `StatusBadge` from `status`.
  - active row → `onMouseEnter` / `onMouseLeave` / `onFocus` → `onActivePointChange`; the row of `activePointIndex` gets the hover background.
  - details → a `button` with the accessible name „Szczegóły punktu …" calling `onSelectSegment` (Q3).
- Context: —
- Cross-cutting artifacts: `src/shared/texts.ts` (table texts).

### T9 — Drawer source blocks

- Files: `src/features/result/SegmentDrawer.tsx` (changed).
- Steps:
  - „Jak oszacowano pułap" → shown when the deciding point has `ceilingEstimated`; its numbers pending Q7.
  - „Dane źródłowe" → `SourceBadge` + `weather.validTimeUtc` (the hour of validity) + the `fetchedAtUtc` of `dataSources`; the raw METAR/TAF or the „Brak" row pending Q6 and Q14.
- Context: —
- Cross-cutting artifacts: `src/shared/texts.ts` (the two blocks' texts).

## Findings

| A#  | Check                                     | Item        | Evidence                                    | Outcome                    |
| --- | ----------------------------------------- | ----------- | ------------------------------------------- | -------------------------- |
| A1  | Library-native | T6 | Technical notes passed the status colour through `pathOptions.className`; `leaflet@1.9.4` adds the class only when the path is created (`node_modules/leaflet/src/layer/vector/SVG.js:99-100`) while a style update rewrites `stroke` from `options.color` (`:128-135`) — a status that changes later (F7) would keep the old class. `pathOptions` is the react-leaflet prop for it (`node_modules/@react-leaflet/core/lib/path.d.ts:5`) | → Technical notes (shown 2026-12-01) |
| A2  | Library-native | T7 | The Y domains of board 2 are fixed (0–3000 ft, `.design/board-2.html:881-887`); `recharts@3.11.3` drops a `ReferenceLine` outside the domain by default (`node_modules/recharts/types/cartesian/ReferenceLine.d.ts:133` `ifOverflow: "discard"`) — a cruise altitude or threshold above the axis would vanish. The library has `'extendDomain'` (`node_modules/recharts/types/util/IfOverflow.d.ts:4`) — no hand-computed domain | → Technical notes (shown 2026-12-01) |
| A3  | Library-native | T1, T3, T8 | `Sheet`, `Table`, `Tooltip`, `Badge`, `Button` are named but cannot be checked: `src/shared/ui/` does not exist and no shadcn/ui package is in `package.json`; ADR-0017 State ("not initialised") | → P2 |
| A4  | Product documentation | T6 | Two boards draw the line style of a status differently: the map `14 6` / `5 5`, width 5 (`.design/board-2.html:656-662`); its legend and board 5 `7 3` / `3 3` / `1 3`, width 4 (`.design/board-2.html:769-801`, `.design/board-5.html:673-703`); „Brak danych" is on no map | → Q16 |
| A5  | Product documentation | T2, T3, T7 | The boards show elements FR-06 and `PROJECT-SPEC.md` §10 (`VerdictCard`, `RouteProfileChart`, „Szczegóły odcinka") do not list: „Lądowanie (ETA B)" and the „Odcinki trasy" bar (`.design/board-2.html:139-166`), the heading and subline (`:103-104`), the strip and the readout (`:842-875`), previous / next segment (`.design/board-3.html:626-645`) | → Q17 |
| A6  | Reuse | T3, T4 | The rule names would be added twice: F2 puts rule texts in `src/shared/texts.ts`, and the boards word the same rules differently per view — „Izoterma 0°C (oblodzenie)" (`.design/board-2.html:435`) vs „Oblodzenie" (`.design/board-3.html:463`); „Porywy − wiatr" (`.design/board-3.html:362`) vs „Porywy − wiatr średni" (`.design/board-4.html:173`); „Burza" (`.design/board-3.html:407`) vs „Burza (CAPE)" (`.design/board-4.html:183`); ADR-0015 (texts in one module) | → Technical notes (shown 2026-12-01) |
| A7  | Product documentation | TT (AC28) | AC28 expects „Można lecieć" for the scenario `clear`; `PROJECT-SPEC.md` §8 names `fixtures/scenarios/clear.json` but not its verdict, and the fixture does not exist yet (spec `2026-12-01-124706-weather-providers`) | → P1 |

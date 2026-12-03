---
spec: ./spec.md
---

> **Spec:** [spec.md](./spec.md) (status lives only there) · **Handoff:** [to-tests-handoff.md](./to-tests-handoff.md) _(on request)_ · **Statuses:** [Status tables](../../sdd/03-status-model.md) · **Checks:** [Task check](../../sdd/06-tasks-and-checks.md#task-check) · [End check](../../sdd/06-tasks-and-checks.md#end-check) · [Tests](../../sdd/06-tasks-and-checks.md#tests-verification-after-accept-id)

# Tasks — 2026-12-01-124716-result-view

## Tasks

- One task = one vertical slice (type correctness is checked once, by the End check). A new domain function, weather rule, provider, endpoint or component: every artifact it needs to be complete (a domain function with its types; a weather rule with its index entry, thresholds and message; an endpoint with its Zod schema and error responses; a component with its prop types, styles and texts) in one task — **without its unit test**. A new/changed file consumed by a generator: the file + regeneration of the generated artifact in one task.
- **Status** — values from the Status tables; at most one `in progress`. The reason for `blocked`/`dropped` — briefly in the Notes column.
- **Task check after every task** — lint and format on the task's files. A task is `done` when it is implemented and the Task check passes.
- **End check once, before `Verification`** — after the code audit: the project type check and the existing tests related to the changed files. A failure → a fix task.
- **Tests only after acceptance** — `TT` starts after `accept <id>`; the tests lock in the behaviour the developer accepted.

| ID  | Status | Task                                                                                                                                                                                                                                                            | Files                          | Covers | Notes |
| --- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ------ | ----- |
| T0  | done   | Preflight: read the ADR index and the ADRs from `spec.md` → ADRs, the area rules for the area, the sections of `PROJECT-SPEC.md` from `spec.md` → Product documentation, the boards of `docs/design.html` from `spec.md` → Design. Record in Notes / Decisions (without these entries T0 is not `done`): `<TARGET>` (the merge-request target branch, `origin/main` by default), the reference implementation (path), the ADRs read, the `PROJECT-SPEC.md` sections and design boards read, any stack-specific End check inputs, the resolution of every `P#` | —                              | P*     |       |
| T1  | done        | Status and source primitives: `StatusIcon` and `StatusBadge` (colour, icon and label for GO, MARGINAL, NO-GO, UNKNOWN), `SourceBadge` (Model, METAR, TAF, Szacowane, Brak), the formatters the result needs (values with units, local time with `Z`, dates), their texts and theme variables | `src/shared/StatusBadge.tsx`, `src/shared/SourceBadge.tsx`, the formatting module of `src/shared/`, `src/shared/texts.ts`, `src/app/globals.css`, `src/shared/ui/` | R8, R9 |       |
| T2  | done        | Result panel with the verdict card: `ResultPanel` (heading, subline, „Edytuj trasę"), `VerdictCard` (status, summary sentence, the four values, „Niepełne dane") and `SegmentsBar` with the counters; the planner shell shows the panel instead of the form after a successful assessment, read from the assessment query | `src/features/result/ResultPanel.tsx`, `src/features/result/VerdictCard.tsx`, `src/features/result/SegmentsBar.tsx`, the planner shell in `src/features/planner/`, `src/shared/texts.ts` | R1, R8, R9, R10, R11 |       |
| T3  | todo   | Segment drawer: `SegmentDrawer` in a shadcn/ui `Sheet` — header, status box with its explanation, the table „Parametry vs progi" for both ends against the thresholds of the profile, previous / next / close; the selected-segment state in the planner shell | `src/features/result/SegmentDrawer.tsx`, the planner shell in `src/features/planner/`, `src/shared/ui/`, `src/shared/texts.ts` | R7, R8, R9, R10 |       |
| T4  | todo   | Reasons: `ReasonList` — „Główne przyczyny" with the first three rows, the toggle to all reasons and back, a row with icon, parameter, value against threshold, kilometre and time that opens the drawer of its segment | `src/features/result/ReasonList.tsx`, `src/features/result/ResultPanel.tsx`, `src/shared/texts.ts` | R2, R8 |       |
| T5  | todo   | Data sources: `DataSources` — „Źródła danych" with a row per source and its fetch time, the raw METAR/TAF block, the model-only statement for A or B, the „Szacowane" note | `src/features/result/DataSources.tsx`, `src/features/result/ResultPanel.tsx`, `src/shared/texts.ts` | R3, R9 |       |
| T6  | todo   | Map: `RouteResultLayer` (segments by status colour and line style, sample points, status icons, the active point with its tooltip, click on a segment → drawer) loaded without SSR as a child of `RouteMap`, `RouteLegend` („Status odcinka"), the hint and the text description of the map; the active-point state in the planner shell | `src/features/result/RouteResultLayer.tsx`, `src/features/result/RouteLegend.tsx`, `RouteMap` and the planner shell in `src/features/planner/`, `src/shared/texts.ts` | R4, R8 |       |
| T7  | todo   | Route profile: `RouteProfileChart` — the „Odcinki" strip, three synchronised charts (ceiling, visibility, gusts) with threshold lines, the cruise-altitude line and the „brak BKN/OVC" gap, the legend, the readout; reports and shows the active point | `src/features/result/RouteProfileChart.tsx`, the planner shell in `src/features/planner/`, `src/shared/texts.ts` | R5, R9 |       |
| T8  | todo   | Points table: `PointsTable` — one row per sample point with its nine columns, source badges, status, the details link that opens the drawer; reports and shows the active point; scrolls sideways inside its container | `src/features/result/PointsTable.tsx`, the planner shell in `src/features/planner/`, `src/shared/ui/`, `src/shared/texts.ts` | R6, R8, R9, R10 |       |
| T9  | todo   | Drawer source blocks: „Jak oszacowano pułap" and „Dane źródłowe" (source badges, validity time, raw METAR/TAF or the „Brak" row) in `SegmentDrawer` | `src/features/result/SegmentDrawer.tsx`, `src/shared/texts.ts` | R3, R7 |       |
| TT  | todo   | Unit tests — only after `accept <id>`: every `auto` AC (assertion on the observable outcome: URL, text, request, returned value) + a test for every new component/hook/util; test titles start with the `FR-`/`NFR-` id; test files only; evidence from the verbose reporter; full gate                                   | `src/shared/StatusBadge.test.tsx`, `src/shared/SourceBadge.test.tsx`, `src/features/result/ResultPanel.test.tsx`, `src/features/result/VerdictCard.test.tsx`, `src/features/result/ReasonList.test.tsx`, `src/features/result/DataSources.test.tsx`, `src/features/result/RouteLegend.test.tsx`, `src/features/result/RouteProfileChart.test.tsx`, `src/features/result/PointsTable.test.tsx`, `src/features/result/SegmentDrawer.test.tsx`, the test of the formatting module, `e2e/main-path.spec.ts` | AC1, AC2, AC3, AC4, AC6, AC7, AC8, AC9, AC10, AC11, AC13, AC16, AC17, AC18, AC19, AC20, AC22, AC25, AC28 |       |
| TN  | todo   | `to-tests-handoff.md` proposal — only on the developer's request (`handoff <id> <template>`), sections and rules from the named template; not requested by `done <id>` → `dropped` ("handoff not requested")                                                  | `to-tests-handoff.md`          | —      |       |

## Verification

One row per AC from `spec.md` + a `GATE` row. `manual` — a human at acceptance (`accept <id>`); `auto` and `GATE` — the agent in the Tests step, after acceptance.

| Check  | Type   | Evidence / how to check                                                                              | Status  | Checked by |
| ------ | ------ | ---------------------------------------------------------------------------------------------------- | ------- | ---------- |
| AC1    | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC2    | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC3    | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC4    | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC5    | manual | With a result on the screen click „Edytuj trasę": the filled form and the route preview come back; „Sprawdź trasę" shows the result again | pending |            |
| AC6    | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC7    | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC8    | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC9    | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC10   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC11   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC12   | manual | At 1440 px, dark theme, compare the result map with board 2 (`.design/board-2.html:526-816`); click a segment: its drawer opens | pending |            |
| AC13   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC14   | manual | At 1440 px, dark theme, compare „Profil trasy" with board 2 (`.design/board-2.html:818-1014`) | pending |            |
| AC15   | manual | Move the pointer along a chart, over a table row and over a sample point on the map: the vertical line, the readout, the ringed point with its tooltip and the table row follow the same point | pending |            |
| AC16   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC17   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC18   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC19   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC20   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC21   | manual | At 1440 px, dark theme, open a middle segment and compare the drawer with board 3 (`.design/board-3.html:27-646`) | pending |            |
| AC22   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC23   | manual | At 1440 px, dark theme, compare the verdict card for GO, MARGINAL, NO-GO and incomplete data (mock scenarios), the status badges and the `SourceBadge` variants with board 5 (`.design/board-5.html:44-310`, `:645-737`) | pending |            |
| AC24   | manual | At 1440 px, dark theme, compare the whole result view with board 2 (`.design/board-2.html`), except the profile select and „Udostępnij link" (F7) | pending |            |
| AC25   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC26   | manual | Search `src/features/result/`, `src/shared/StatusBadge.tsx`, `src/shared/SourceBadge.tsx` for Polish text: none; on the screen: kt, ft, m, km with NM | pending |            |
| AC27   | manual | At a width of 360 px: one column, the map full width, only the table scrolls sideways, the drawer covers the screen | pending |            |
| AC28   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| GATE   | auto   | Full gate (`npm run gate`) — run by the agent in the Tests step                                      | pending |            |

## Notes / Decisions

Non-obvious decisions, deviations from the defaults, reasons for `dropped`/`fail`, T0 results, changed assertions of existing tests. Cross-cutting findings (candidates for an ADR or for a rule in the agent guidelines) are marked `→ promote`. Review comments: one task "Review fixes — round k" per round (the checklist here, under a dated `T<n>` entry).

- 2026-12-01 — Spec 6 of 7 for HeliRoute (F1–F7 of `PROJECT-SPEC.md` §12), drafted in the order of implementation: it is implemented on top of `2026-12-01-124712-planner-ui` (F5) and, through it, F1–F4 (P1); `2026-12-01-124720-profiles-and-sharing` (F7) then adds the profile select and „Udostępnij link" to the result panel built here.
- 2026-12-01 — The drawer (T3) comes before the reasons, the map and the table (T4, T6, T8) — each of them opens it, so every slice is complete when it is done.
- 2026-12-01 — AC28 is the one end-to-end test of NFR-09 (ADR-0016): its file `e2e/main-path.spec.ts` is written in `TT`, and its evidence is the passed line of the Playwright run (`npm run test:e2e`, part of the full gate), not a Vitest line.
- 2026-12-01 — The result components take the assessment and the profile as props and hold no copy of them, so the local recalculation of F7 only changes what the planner shell passes in — why: ADR-0010 and FR-07.

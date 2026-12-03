---
spec: ./spec.md
---

> **Spec:** [spec.md](./spec.md) (status lives only there) · **Handoff:** [to-tests-handoff.md](./to-tests-handoff.md) _(on request)_ · **Statuses:** [Status tables](../../sdd/03-status-model.md) · **Checks:** [Task check](../../sdd/06-tasks-and-checks.md#task-check) · [End check](../../sdd/06-tasks-and-checks.md#end-check) · [Tests](../../sdd/06-tasks-and-checks.md#tests-verification-after-accept-id)

# Tasks — 2026-12-01-124657-route-geometry

## Tasks

- One task = one vertical slice (type correctness is checked once, by the End check). A new domain function, weather rule, provider, endpoint or component: every artifact it needs to be complete (a domain function with its types; a weather rule with its index entry, thresholds and message; an endpoint with its Zod schema and error responses; a component with its prop types, styles and texts) in one task — **without its unit test**. A new/changed file consumed by a generator: the file + regeneration of the generated artifact in one task.
- **Status** — values from the Status tables; at most one `in progress`. The reason for `blocked`/`dropped` — briefly in the Notes column.
- **Task check after every task** — lint and format on the task's files. A task is `done` when it is implemented and the Task check passes.
- **End check once, before `Verification`** — after the code audit: the project type check and the existing tests related to the changed files. A failure → a fix task.
- **Tests only after acceptance** — `TT` starts after `accept <id>`; the tests lock in the behaviour the developer accepted.

| ID  | Status | Task                                                                                                                                                                                                                                                            | Files                          | Covers | Notes |
| --- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ------ | ----- |
| T0  | done   | Preflight: read the ADR index and the ADRs from `spec.md` → ADRs, the area rules for the area, the sections of `PROJECT-SPEC.md` from `spec.md` → Product documentation, the boards of `docs/design.html` from `spec.md` → Design. Record in Notes / Decisions (without these entries T0 is not `done`): `<TARGET>` (the merge-request target branch, `origin/main` by default), the reference implementation (path), the ADRs read, the `PROJECT-SPEC.md` sections and design boards read, any stack-specific End check inputs, the resolution of every `P#` | —                              | P*     |       |
| T1  | done   | Route summary: the types `LatLon`, `FlightParams`, `SamplePoint` (§7) and `greatCircle()` — `distanceKm`, `distanceNm`, `trueCourseDeg`, `flightTimeMin` for A, B and a cruise speed | `src/domain/types.ts`, `src/domain/geometry/greatCircle.ts` | R1, R4 |       |
| T2  | done   | ETA: `eta()` — the departure time + distance from A / cruise speed, as an ISO 8601 UTC string | `src/domain/geometry/eta.ts` | R3, R4 |       |
| T3  | done   | Sampling: `sampleRoute()` with the constant `SAMPLE_STEP_KM` — the points every 10 km plus A and B on the great circle, at least 3 points, each with `index`, `distanceFromStartKm` and `etaUtc` | `src/domain/geometry/sampleRoute.ts` | R2, R3, R4 |       |
| TT  | done   | Unit tests — only after `accept <id>`: every `auto` AC (assertion on the observable outcome: URL, text, request, returned value) + a test for every new component/hook/util; test titles start with the `FR-`/`NFR-` id; test files only; evidence from the verbose reporter; full gate                                   | `src/domain/geometry/greatCircle.test.ts`, `src/domain/geometry/eta.test.ts`, `src/domain/geometry/sampleRoute.test.ts` | AC1, AC2, AC3, AC4, AC5, AC6, AC8 |       |
| TN  | todo   | `to-tests-handoff.md` proposal — only on the developer's request (`handoff <id> <template>`), sections and rules from the named template; not requested by `done <id>` → `dropped` ("handoff not requested")                                                  | `to-tests-handoff.md`          | —      |       |

## Verification

One row per AC from `spec.md` + a `GATE` row. `manual` — a human at acceptance (`accept <id>`); `auto` and `GATE` — the agent in the Tests step, after acceptance.

| Check  | Type   | Evidence / how to check                                                                              | Status  | Checked by |
| ------ | ------ | ---------------------------------------------------------------------------------------------------- | ------- | ---------- |
| AC1    | auto   | src/domain/geometry/greatCircle.test.ts > FR-03 / geometry > FR-03: distance, course and flight time for 50°N–51°N at 100 kt the passed test line from the verbose reporter (`file > describe > title`) | pass    | agent (2026-12-01) |
| AC2    | auto   | src/domain/geometry/greatCircle.test.ts > FR-03 / geometry > FR-03: true course 180° south and 270.4° west the passed test line from the verbose reporter (`file > describe > title`) | pass    | agent (2026-12-01) |
| AC3    | auto   | src/domain/geometry/sampleRoute.test.ts > FR-03 sampling > FR-03: 95 km route has 11 points and 10 segments the passed test line from the verbose reporter (`file > describe > title`) | pass    | agent (2026-12-01) |
| AC4    | auto   | src/domain/geometry/sampleRoute.test.ts > FR-03 sampling > FR-03: intermediate points lie on the great circle the passed test line from the verbose reporter (`file > describe > title`) | pass    | agent (2026-12-01) |
| AC5    | auto   | src/domain/geometry/sampleRoute.test.ts > FR-03 sampling > FR-03: 6 km route has 3 points including midpoint the passed test line from the verbose reporter (`file > describe > title`) | pass    | agent (2026-12-01) |
| AC6    | auto   | src/domain/geometry/eta.test.ts > FR-03 ETA > FR-03: ETA at 0 km and 92.6 km from departure the passed test line from the verbose reporter (`file > describe > title`) | pass    | agent (2026-12-01) |
| AC7    | manual | Run the lint command of AC7 on the four files: no errors; no import from `react`, `react-dom` or `next` in them | pass    | Krzysztof Drozdowski (2026-12-01) |
| AC8    | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pass    | agent (2026-12-01) |
| GATE   | auto   | Full gate (`npm run gate`) — run by the agent in the Tests step                                      | pass    | agent (2026-12-01) |

## Notes / Decisions

Non-obvious decisions, deviations from the defaults, reasons for `dropped`/`fail`, T0 results, changed assertions of existing tests. Cross-cutting findings (candidates for an ADR or for a rule in the agent guidelines) are marked `→ promote`. Review comments: one task "Review fixes — round k" per round (the checklist here, under a dated `T<n>` entry).

- 2026-12-01 — Spec 1 of 7 for HeliRoute (F1–F7 of `PROJECT-SPEC.md` §12), drafted in the order of implementation — the next one, `2026-12-01-124701-rule-engine` (F2), extends `src/domain/types.ts` created here, so each spec is implemented on top of the previous one.
- 2026-12-01 — T0: `<TARGET>` origin/main; reference: none; ADRs ADR-0003,0006,0008,0014; PRODUCT §12 F1, FR-03, §5–§7, §9; Design —; End check: geometry paths only; every P# resolved.
- 2026-12-01 — End check: clean
- 2026-12-01 — Code audit (mode code): geometry deliverable only — no new A#; plan findings A1–A2 already in Technical notes; duplicate F1 subagent [Implement F1 route-geometry](425619b3-9157-44bb-b79d-a8ef64ac4759) stopped at preflight — implementation owned by main session.

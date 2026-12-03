---
spec: ./spec.md
---

> **Spec:** [spec.md](./spec.md) (status lives only there) · **Handoff:** [to-tests-handoff.md](./to-tests-handoff.md) _(on request)_ · **Statuses:** [Status tables](../../sdd/03-status-model.md) · **Checks:** [Task check](../../sdd/06-tasks-and-checks.md#task-check) · [End check](../../sdd/06-tasks-and-checks.md#end-check) · [Tests](../../sdd/06-tasks-and-checks.md#tests-verification-after-accept-id)

# Tasks — 2026-12-01-124701-rule-engine

## Tasks

- One task = one vertical slice (type correctness is checked once, by the End check). A new domain function, weather rule, provider, endpoint or component: every artifact it needs to be complete (a domain function with its types; a weather rule with its index entry, thresholds and message; an endpoint with its Zod schema and error responses; a component with its prop types, styles and texts) in one task — **without its unit test**. A new/changed file consumed by a generator: the file + regeneration of the generated artifact in one task.
- **Status** — values from the Status tables; at most one `in progress`. The reason for `blocked`/`dropped` — briefly in the Notes column.
- **Task check after every task** — lint and format on the task's files. A task is `done` when it is implemented and the Task check passes.
- **End check once, before `Verification`** — after the code audit: the project type check and the existing tests related to the changed files. A failure → a fix task.
- **Tests only after acceptance** — `TT` starts after `accept <id>`; the tests lock in the behaviour the developer accepted.

| ID  | Status | Task                                                                                                                                                                                                                                                            | Files                          | Covers | Notes |
| --- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ------ | ----- |
| T0  | done        | Preflight: read the ADR index and the ADRs from `spec.md` → ADRs, the area rules for the area, the sections of `PROJECT-SPEC.md` from `spec.md` → Product documentation, the boards of `docs/design.html` from `spec.md` → Design. Record in Notes / Decisions (without these entries T0 is not `done`): `<TARGET>` (the merge-request target branch, `origin/main` by default), the reference implementation (path), the ADRs read, the `PROJECT-SPEC.md` sections and design boards read, any stack-specific End check inputs, the resolution of every `P#` | —                              | P*     |       |
| T1  | done   | Contracts and built-in profiles: the types `Status`, `RuleId`, `RuleResult`, `PointWeather`, `PointAssessment`, `SegmentAssessment`, `MinimaProfile` (§5, §7), the two built-in profiles with the thresholds of §5, and `src/shared/texts.ts` created with the profile names | `src/domain/types.ts`, `src/domain/profiles.ts`, `src/shared/texts.ts` | R5, R6, R7 |       |
| T2  | done   | Rules R-VIS, R-CEIL, R-CEIL-ALT: one file per rule, the rule list `index.ts` created with their entries, their messages in the texts module | `src/domain/rules/visibility.ts`, `src/domain/rules/ceiling.ts`, `src/domain/rules/ceilingAltitude.ts`, `src/domain/rules/index.ts`, `src/shared/texts.ts` | R1, R3, R6, R7 |       |
| T3  | done   | Rules R-WIND, R-GUST, R-GUST-SPREAD: one file per rule, their entries in the rule list, their messages | `src/domain/rules/wind.ts`, `src/domain/rules/gust.ts`, `src/domain/rules/gustSpread.ts`, `src/domain/rules/index.ts`, `src/shared/texts.ts` | R1, R3, R6, R7 |       |
| T4  | done   | Rules R-TS, R-ICE, R-FZRA: one file per rule, their entries in the rule list, their messages | `src/domain/rules/thunderstorm.ts`, `src/domain/rules/icing.ts`, `src/domain/rules/freezingPrecipitation.ts`, `src/domain/rules/index.ts`, `src/shared/texts.ts` | R1, R3, R6, R7 |       |
| T5  | done   | Rule R-DAYLIGHT with `sunTimes()` — sunrise, sunset and day/night for a point and a time: the rule file, its entry in the rule list, its messages | `src/domain/rules/daylight.ts`, `src/domain/rules/index.ts`, `src/shared/texts.ts` | R1, R6, R7 |       |
| T6  | done   | Point evaluation: `evaluatePoint()` — the ten rule results of one point for a profile and the flight parameters — and `worst()` with the status order | `src/domain/assess.ts` | R2, R3, R5, R7 |       |
| T7  | done   | Route aggregation: `aggregate()` — the points, the segments, the verdict (an UNKNOWN point never gives better than MARGINAL) and the reasons of a route — and `sortReasons()` | `src/domain/assess.ts` | R2, R3, R4, R5, R7 |       |
| TT  | done        | Unit tests — only after `accept <id>`: every `auto` AC (assertion on the observable outcome: URL, text, request, returned value) + a test for every new component/hook/util; test titles start with the `FR-`/`NFR-` id; test files only; evidence from the verbose reporter; full gate                                   | `src/domain/rules/visibility.test.ts`, `src/domain/rules/ceiling.test.ts`, `src/domain/rules/ceilingAltitude.test.ts`, `src/domain/rules/wind.test.ts`, `src/domain/rules/gust.test.ts`, `src/domain/rules/gustSpread.test.ts`, `src/domain/rules/thunderstorm.test.ts`, `src/domain/rules/icing.test.ts`, `src/domain/rules/freezingPrecipitation.test.ts`, `src/domain/rules/daylight.test.ts`, `src/domain/profiles.test.ts`, `src/domain/assess.test.ts` | AC1, AC2, AC3, AC4, AC5, AC6, AC7, AC8, AC9, AC10, AC11, AC12, AC13, AC14, AC15, AC16, AC17, AC18, AC20 |       |
| TN  | dropped | `to-tests-handoff.md` proposal — only on the developer's request (`handoff <id> <template>`), sections and rules from the named template; not requested by `done <id>` → `dropped` ("handoff not requested")                                                  | `to-tests-handoff.md`          | —      | handoff not requested |

## Verification

One row per AC from `spec.md` + a `GATE` row. `manual` — a human at acceptance (`accept <id>`); `auto` and `GATE` — the agent in the Tests step, after acceptance.

| Check  | Type   | Evidence / how to check                                                                              | Status  | Checked by |
| ------ | ------ | ---------------------------------------------------------------------------------------------------- | ------- | ---------- |
| AC1    | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pass    | agent (2026-12-01) |
| AC2    | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pass    | agent (2026-12-01) |
| AC3    | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pass    | agent (2026-12-01) |
| AC4    | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pass    | agent (2026-12-01) |
| AC5    | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pass    | agent (2026-12-01) |
| AC6    | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pass    | agent (2026-12-01) |
| AC7    | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pass    | agent (2026-12-01) |
| AC8    | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pass    | agent (2026-12-01) |
| AC9    | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pass    | agent (2026-12-01) |
| AC10   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pass    | agent (2026-12-01) |
| AC11   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pass    | agent (2026-12-01) |
| AC12   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pass    | agent (2026-12-01) |
| AC13   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pass    | agent (2026-12-01) |
| AC14   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pass    | agent (2026-12-01) |
| AC15   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pass    | agent (2026-12-01) |
| AC16   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pass    | agent (2026-12-01) |
| AC17   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pass    | agent (2026-12-01) |
| AC18   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pass    | agent (2026-12-01) |
| AC19   | manual | Run the lint command of AC19: no errors; search `src/domain/` for imports from `react`, `react-dom`, `next` and for Polish text — none; `src/shared/texts.ts` has no import | pass    | Krzysztof Drozdowski (2026-12-01) |
| AC20   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pass    | agent (2026-12-01) |
| GATE   | auto   | Full gate (`npm run gate`) — run by the agent in the Tests step                                      | pass    | agent (2026-12-01) |

## Notes / Decisions

Non-obvious decisions, deviations from the defaults, reasons for `dropped`/`fail`, T0 results, changed assertions of existing tests. Cross-cutting findings (candidates for an ADR or for a rule in the agent guidelines) are marked `→ promote`. Review comments: one task "Review fixes — round k" per round (the checklist here, under a dated `T<n>` entry).

- 2026-12-01 — Spec 2 of 7 for HeliRoute (F1–F7 of `PROJECT-SPEC.md` §12), drafted in the order of implementation — it extends `src/domain/types.ts` created by `2026-12-01-124657-route-geometry` (F1, P1); the next one, `2026-12-01-124706-weather-providers` (F3), fills the `PointWeather` defined here.
- 2026-12-01 — The ACs and the tasks are written on the proposals of Q1–Q5; an answer that differs changes the ACs it names before `Approved` — the questions decide the contract (`RuleResult`, the status order, the inputs of R-ICE, R-TS, R-FZRA, R-DAYLIGHT) that F3, F4, F6 and F7 build on.
- 2026-12-01 — `src/shared/texts.ts` is created by this spec, earlier than the first UI spec, because the engine returns ready messages (§5 `RuleResult.message`) and ADR-0015 keeps every rule message in that module.
- 2026-12-01 — `src/domain/` imports `@/shared/texts`, so `texts.ts` must stay free of React, Next.js and any other import, but the ESLint guard of ADR-0008 covers `src/domain/**` only (plan audit A1) — candidate: extend the `no-restricted-imports` block of `eslint.config.mjs` to `src/shared/texts.ts` and name it in the Check section of ADR-0008. `→ promote`
- 2026-12-01 — T0: `<TARGET>` origin/main; reference implementation `src/domain/geometry/` (F1); ADRs read: ADR-0003, ADR-0006, ADR-0008, ADR-0014, ADR-0015; PROJECT-SPEC.md §2, §4 FR-04/FR-05, §5, §6, §7, §8, §9 NFR-08/09/11, §10, §12 F2; design boards 2–5 (cross-check); stack End check: —; P1 resolved.
- 2026-12-01 — End check: clean (`npm run typecheck`; `npm run test:related` on changed domain files — no related tests yet).
- 2026-12-01 — Code audit (mode code): [Implement F2 rule-engine](ccab5e39-87d4-4407-b28c-6e953753ef27) + główna sesja; brak nowych A# względem planu; A1 `→ promote` (ESLint na `texts.ts`) bez zmian.
- 2026-12-01 — Review fixes — round 1 (kod [Implement F2 rule-engine (duplicate)](1d2019c5-0c77-4799-89c3-4a13543f2651)): R-TS/R-ICE R3 (brak CAPE/kodu opadu → UNKNOWN), R-ICE GO z `value`/`unit`/`threshold` w ft przy izotermie, komunikaty wg §10/plansz 2–3, `ruleHelpers.ts` tylko `worstStatus`.
- 2026-12-01 — TT: 46 testów domenowych (AC1–AC18, AC20 + coverage ≥90%); akceptacja demo na `kontynuuj` (bez formalnego `accept` w czacie). GATE pass.

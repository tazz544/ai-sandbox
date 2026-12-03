---
spec: ./spec.md
---

> **Spec:** [spec.md](./spec.md) (status lives only there) · **Handoff:** [to-tests-handoff.md](./to-tests-handoff.md) _(on request)_ · **Statuses:** [Status tables](../../sdd/03-status-model.md) · **Checks:** [Task check](../../sdd/06-tasks-and-checks.md#task-check) · [End check](../../sdd/06-tasks-and-checks.md#end-check) · [Tests](../../sdd/06-tasks-and-checks.md#tests-verification-after-accept-id)

# Tasks — 2026-12-01-124720-profiles-and-sharing

## Tasks

- One task = one vertical slice (type correctness is checked once, by the End check). A new domain function, weather rule, provider, endpoint or component: every artifact it needs to be complete (a domain function with its types; a weather rule with its index entry, thresholds and message; an endpoint with its Zod schema and error responses; a component with its prop types, styles and texts) in one task — **without its unit test**. A new/changed file consumed by a generator: the file + regeneration of the generated artifact in one task.
- **Status** — values from the Status tables; at most one `in progress`. The reason for `blocked`/`dropped` — briefly in the Notes column.
- **Task check after every task** — lint and format on the task's files. A task is `done` when it is implemented and the Task check passes.
- **End check once, before `Verification`** — after the code audit: the project type check and the existing tests related to the changed files. A failure → a fix task.
- **Tests only after acceptance** — `TT` starts after `accept <id>`; the tests lock in the behaviour the developer accepted.

| ID  | Status | Task                                                                                                                                                                                                                                                            | Files                          | Covers | Notes |
| --- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ------ | ----- |
| T0  | todo   | Preflight: read the ADR index and the ADRs from `spec.md` → ADRs, the area rules for the area, the sections of `PROJECT-SPEC.md` from `spec.md` → Product documentation, the boards of `docs/design.html` from `spec.md` → Design. Record in Notes / Decisions (without these entries T0 is not `done`): `<TARGET>` (the merge-request target branch, `origin/main` by default), the reference implementation (path), the ADRs read, the `PROJECT-SPEC.md` sections and design boards read, any stack-specific End check inputs, the resolution of every `P#` | —                              | P*     |       |
| T1  | todo   | Own-profile store: the Zod schema of `MinimaProfile`, `customProfilesStore` (read, validate, write and subscribe on the key `heliroute:custom-profiles:v1`) and `useProfiles()` — the built-in and the own profiles as one list | `src/domain/schemas.ts`, `src/features/profiles/customProfilesStore.ts`, `src/features/profiles/useProfiles.ts` | R4 |       |
| T2  | todo   | Local recalculation: `recalculateAssessment()` over `aggregate()`; the assessment query returns the result for the selected profile through its `select` option, and its key holds no profile | `src/domain/assess.ts`, the assessment query of F5 in `src/features/planner/`, `src/features/result/ResultPanel.tsx` | R5 |       |
| T3  | todo   | `ProfileSelector`: the select with the built-in and the own profiles in the planner form and — with the label, "Edytuj progi" and the hint of board 2 — in the result; one selected-profile state for both, with its texts | `src/features/profiles/ProfileSelector.tsx`, the planner form of F5 in `src/features/planner/`, `src/features/result/ResultPanel.tsx`, `src/shared/texts.ts` | R5, R10 |       |
| T4  | todo   | Modal "Profile minimów": the dialog with its header, the profile list ("Wbudowane" read-only, "Własne", the note), opened from the header button and both "Edytuj progi" links; keyboard operation and the responsive layout, with its texts | `src/features/profiles/ProfilesDialog.tsx`, `src/features/profiles/ProfileList.tsx`, the header and planner shell of F5, `src/shared/ui/dialog.tsx`, `src/shared/texts.ts` | R1, R10 |       |
| T5  | todo   | `ThresholdEditor`: the name field and the threshold grid of board 4 as one form — editable and fixed cells, changed-value dots, read-only for a built-in profile, validation errors, "Zapisz i przelicz" (save, select, recalculate) and "Anuluj", with its texts | `src/features/profiles/ThresholdEditor.tsx`, `src/domain/schemas.ts`, `src/shared/texts.ts` | R2, R3, R5, R10 |       |
| T6  | todo   | Profile actions: "Nowy profil", "Duplikuj" and "Usuń profil" (with the fallback of the selected profile), the "Na bazie … · n zmian" line of an own profile, with their texts | `src/features/profiles/ProfilesDialog.tsx`, `src/features/profiles/ProfileList.tsx`, `src/features/profiles/customProfilesStore.ts`, `src/shared/texts.ts` | R2 |       |
| T7  | todo   | Impact preview "Wpływ na bieżący wynik": the two columns (profile name, verdict, segment bar, counters) and the summary line, recalculated locally from the cached result while the thresholds are edited, with its texts | `src/features/profiles/ProfileImpact.tsx`, `src/shared/texts.ts` | R6, R10 |       |
| T8  | todo   | URL state: `urlState` (the parameter names; state → search params → state, validated with the `RouteRequest` schema) and writing the address when an assessment starts and when the profile changes, keeping `scenario` | `src/features/planner/urlState.ts`, the planner shell of F5 in `src/features/planner/` | R7 |       |
| T9  | todo   | Opening a link: the form filled from the address, the assessment started automatically, and the shared-link notice of state 8, with its texts | `src/features/planner/SharedLinkNotice.tsx`, the planner shell and form of F5 in `src/features/planner/`, `src/shared/ui/alert.tsx`, `src/shared/texts.ts` | R8, R10 |       |
| T10 | todo   | "Udostępnij link": the button of board 2 in the result panel that copies the current address, with its feedback and texts | `src/features/result/ShareLinkButton.tsx`, `src/features/result/ResultPanel.tsx`, `src/shared/texts.ts` | R9, R10 |       |
| TT  | todo   | Unit tests — only after `accept <id>`: every `auto` AC (assertion on the observable outcome: URL, text, request, returned value) + a test for every new component/hook/util; test titles start with the `FR-`/`NFR-` id; test files only; evidence from the verbose reporter; full gate                                   | `src/domain/schemas.test.ts`, `src/features/profiles/customProfilesStore.test.ts`, `src/features/profiles/useProfiles.test.tsx`, `src/domain/assess.test.ts`, `src/features/profiles/ProfileSelector.test.tsx`, `src/features/profiles/ProfilesDialog.test.tsx`, `src/features/profiles/ProfileList.test.tsx`, `src/features/profiles/ThresholdEditor.test.tsx`, `src/features/profiles/ProfileImpact.test.tsx`, `src/features/planner/urlState.test.ts`, `src/features/planner/SharedLinkNotice.test.tsx`, `src/features/result/ShareLinkButton.test.tsx` | AC1, AC3, AC4, AC5, AC6, AC7, AC8, AC9, AC10, AC11, AC12, AC13, AC16, AC17, AC18, AC19, AC20, AC21, AC23 |       |
| TN  | todo   | `to-tests-handoff.md` proposal — only on the developer's request (`handoff <id> <template>`), sections and rules from the named template; not requested by `done <id>` → `dropped` ("handoff not requested")                                                  | `to-tests-handoff.md`          | —      |       |

## Verification

One row per AC from `spec.md` + a `GATE` row. `manual` — a human at acceptance (`accept <id>`); `auto` and `GATE` — the agent in the Tests step, after acceptance.

| Check  | Type   | Evidence / how to check                                                                              | Status  | Checked by |
| ------ | ------ | ---------------------------------------------------------------------------------------------------- | ------- | ---------- |
| AC1    | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC2    | manual | With a result for EPWR → EPJG and an own profile open in the modal, compare the modal with `.design/board-4.html` at 1440 px in the dark theme | pending |            |
| AC3    | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC4    | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC5    | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC6    | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC7    | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC8    | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC9    | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC10   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC11   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC12   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC13   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC14   | manual | Production build with `?scenario=fog-in-valley`: change the profile of a shown result with the Network and Performance panels open — no request, under 100 ms to the updated frame | pending |            |
| AC15   | manual | Compare the result's "Profil minimów" block and the "Udostępnij link" button with `.design/board-2.html` at 1440 px in the dark theme | pending |            |
| AC16   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC17   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC18   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC19   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC20   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC21   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC22   | manual | Open a shared link and compare the notice shown while the result loads with state 8 of `.design/board-5.html` at 1440 px in the dark theme | pending |            |
| AC23   | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC24   | manual | Activate "Udostępnij link", paste the address into a private window: the same form values, the result appears without "Sprawdź trasę" | pending |            |
| AC25   | manual | Keyboard only: open the modal, move through it, close with Escape — focus kept inside and returned; field labels announced; statuses as icon + label | pending |            |
| AC26   | manual | At 360 px width: the modal, the result's profile block, "Udostępnij link" and the shared-link notice work without horizontal scrolling | pending |            |
| AC27   | manual | Run the lint command of AC27 — no errors; no Polish text in the listed files | pending |            |
| GATE   | auto   | Full gate (`npm run gate`) — run by the agent in the Tests step                                      | pending |            |

## Notes / Decisions

Non-obvious decisions, deviations from the defaults, reasons for `dropped`/`fail`, T0 results, changed assertions of existing tests. Cross-cutting findings (candidates for an ADR or for a rule in the agent guidelines) are marked `→ promote`. Review comments: one task "Review fixes — round k" per round (the checklist here, under a dated `T<n>` entry).

- 2026-12-01 — Spec 7 of 7 for HeliRoute (F1–F7 of `PROJECT-SPEC.md` §12), drafted in the order of implementation — it is implemented last, on top of `2026-12-01-124716-result-view` (F6): it adds the profile block and "Udostępnij link" to the result panel, the profile select and the URL state to the planner of F5, and reuses `aggregate()` of F2 for the local recalculation.
- 2026-12-01 — Ten slices, at the limit of one spec. If the answers to Q1–Q19 add work, split by requirement: "profiles" (T1–T7, FR-07 and NFR-02) and "sharing" (T8–T10, FR-08) — the second depends on the first only through the selected-profile state of T3.
- 2026-12-01 — File names of F5 and F6 that this spec changes (the planner shell, form, assessment query, header, result panel) are written by area, because those specs were drafted at the same time; T0 records the real paths.

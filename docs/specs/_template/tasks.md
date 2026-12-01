---
spec: ./spec.md
---

> **Spec:** [spec.md](./spec.md) (status lives only there) · **Handoff:** [to-tests-handoff.md](./to-tests-handoff.md) _(on request)_ · **Statuses:** [Status tables](../../sdd/03-status-model.md) · **Checks:** [Task check](../../sdd/06-tasks-and-checks.md#task-check) · [End check](../../sdd/06-tasks-and-checks.md#end-check) · [Tests](../../sdd/06-tasks-and-checks.md#tests-verification-after-accept-id)

# Tasks — <id>

## Tasks

- One task = one vertical slice (type correctness is checked once, by the End check). A new domain function, weather rule, provider, endpoint or component: every artifact it needs to be complete (a domain function with its types; a weather rule with its index entry, thresholds and message; an endpoint with its Zod schema and error responses; a component with its prop types, styles and texts) in one task — **without its unit test**. A new/changed file consumed by a generator: the file + regeneration of the generated artifact in one task.
- **Status** — values from the Status tables; at most one `in progress`. The reason for `blocked`/`dropped` — briefly in the Notes column.
- **Task check after every task** — lint and format on the task's files. A task is `done` when it is implemented and the Task check passes.
- **End check once, before `Verification`** — after the code audit: the project type check and the existing tests related to the changed files. A failure → a fix task.
- **Tests only after acceptance** — `TT` starts after `accept <id>`; the tests lock in the behaviour the developer accepted.

| ID  | Status | Task                                                                                                                                                                                                                                                            | Files                          | Covers | Notes |
| --- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ------ | ----- |
| T0  | todo   | Preflight: read the ADR index and the ADRs from `spec.md` → ADRs, the area rules for the area, the sections of `PROJECT-SPEC.md` from `spec.md` → Product documentation, the boards of `docs/design.html` from `spec.md` → Design. Record in Notes / Decisions (without these entries T0 is not `done`): `<TARGET>` (the merge-request target branch, `origin/main` by default), the reference implementation (path), the ADRs read, the `PROJECT-SPEC.md` sections and design boards read, any stack-specific End check inputs, the resolution of every `P#` | —                              | P*     |       |
| T1  | todo   | <Component X: the full vertical slice>                                                                                                                                                                                                                         | `<path/to/component/>`         | R1     |       |
| T2  | todo   | <Route / endpoint / config Y: the file + regeneration>                                                                                                                                                                                                         | `<path/to/file>`               | R2     |       |
| TT  | todo   | Unit tests — only after `accept <id>`: every `auto` AC (assertion on the observable outcome: URL, text, request, returned value) + a test for every new component/hook/util; test titles start with the `FR-`/`NFR-` id; test files only; evidence from the verbose reporter; full gate                                   | `<path/to/file>.test.tsx`      | AC1    |       |
| TN  | todo   | `to-tests-handoff.md` proposal — only on the developer's request (`handoff <id> <template>`), sections and rules from the named template; not requested by `done <id>` → `dropped` ("handoff not requested")                                                  | `to-tests-handoff.md`          | —      |       |

## Verification

One row per AC from `spec.md` + a `GATE` row. `manual` — a human at acceptance (`accept <id>`); `auto` and `GATE` — the agent in the Tests step, after acceptance.

| Check  | Type   | Evidence / how to check                                                                              | Status  | Checked by |
| ------ | ------ | ---------------------------------------------------------------------------------------------------- | ------- | ---------- |
| AC1    | auto   | Filled by the agent in the Tests step: the passed test line from the verbose reporter (`file > describe > title`) | pending |            |
| AC2    | manual | Scenario from `spec.md` — checked at acceptance                                                      | pending |            |
| GATE   | auto   | Full gate (`npm run gate`) — run by the agent in the Tests step                                      | pending |            |

## Notes / Decisions

Non-obvious decisions, deviations from the defaults, reasons for `dropped`/`fail`, T0 results, changed assertions of existing tests. Cross-cutting findings (candidates for an ADR or for a rule in the agent guidelines) are marked `→ promote`. Review comments: one task "Review fixes — round k" per round (the checklist here, under a dated `T<n>` entry).

- YYYY-MM-DD — <decision> — why.

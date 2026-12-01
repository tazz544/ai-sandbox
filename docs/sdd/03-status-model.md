# 03 — Status model

Status tokens are **fixed** (in English) — do not translate them and do not invent new ones. The tooling validates them (`node scripts/sdd.mjs set-field`, `node scripts/sdd.mjs set-cell`).

## Specification status

The `status:` field in the `spec.md` front matter (the only place).

| Status | Meaning | Set by | Entry criterion | Next | Implementation allowed |
| --- | --- | --- | --- | --- | --- |
| `Draft` | Spec in preparation, freely editable | agent (`spec-new`) | folder created by `node scripts/sdd.mjs new` | `Approved`, `Abandoned` | ❌ |
| `Approved` | Scope frozen, ready for work | user; agent only after an explicit `approve <id>` (also fills `approved:`) | `spec-audit` (mode plan) run at this `approve <id>` with no new finding, every `A#` resolved; all Open questions and Prerequisites resolved (no `proposed` ADR raised by the spec still pending); every `R#` has an AC and a task; `lint` clean | `In progress`, `Abandoned` | ✅ |
| `In progress` | Implementation ongoing | agent | `implement <id>` — set as the agent's first action, before any task changes status; or back from `Verification` with fix tasks (`TT` returns to `todo`) | `Blocked`, `Verification` | ✅ |
| `Blocked` | Work stopped, waiting for the user | agent | a task is `blocked` (reason in the Notes column) or a spec change is pending | `In progress` (once resolved by the user) | ❌ |
| `Verification` | Implemented; acceptance by a human, then unit tests by the agent | agent | all implementation tasks (all but `TT`, `TN`) `done`/`dropped`, each with a clean Task check; code audit resolved (no open `A#`, no pending `proposed` ADR); End check clean (a dated `End check: clean` line in `Notes / Decisions`) | `Done`, `In progress` (if something failed) | tests only, after `accept <id>` |
| `Done` | Closed | user; agent only after an explicit `done <id>` (the agent asks for it once every row is `pass`) | every Verification row = `pass` (`manual` at acceptance, `auto`/`GATE` in the Tests step); `TT` `done`; `TN` `done` or `dropped` (handoff not requested) | — (immutable) | ❌ |
| `Abandoned` | Abandoned (folder stays) | user | user's decision | — | ❌ |

## Task status

The **Status** column of the `Tasks` table in `tasks.md` (the only place tracking progress).

| Status | Meaning | Set by |
| --- | --- | --- |
| `todo` | Not started | agent |
| `in progress` | In progress — at most one task at a time | agent |
| `blocked` | Stuck (incl. awaiting a decision on a `proposed` ADR); reason in the Notes column; spec → `Blocked` | agent |
| `done` | Implemented and its Task check is clean | agent |
| `dropped` | Not needed; reason in `Notes / Decisions`; if it covered an `R#`/`AC#` — only with user consent | agent |

## Verification status

The **Status** column of the `Verification` table in `tasks.md`.

| Status | Meaning | Set by |
| --- | --- | --- |
| `pending` | Not checked yet | — |
| `pass` | Met | `manual`: a human at acceptance (the agent records it on their report or on `accept <id>`, stating who in "Checked by"); `auto`: the agent in the Tests step, with evidence — the passed test line from the verbose reporter; `GATE`: the agent's full-gate run in the Tests step, or a human |
| `fail` | Not met; description in `Notes / Decisions`; spec goes back to `In progress` with fix tasks | whoever performed the check |

Verification rows: one per AC (`auto` or `manual`, same type as the AC) and a `GATE` row for the full gate.

## Invariants

Check them at the **start and end of every turn**; on violation, stop and report it — do not fix it silently.

1. At most one task `in progress`.
2. A task `blocked` ⇒ the spec is `Blocked`.
3. A task beyond `todo` ⇒ the spec is not `Draft` or `Approved`.
4. `Verification` ⇒ all implementation tasks `done`/`dropped`, and no `proposed` ADR raised by the spec is pending.
5. `TT` beyond `todo`, or an `auto` row = `pass` ⇒ every `manual` row = `pass` (the solution was accepted).
6. `Done` ⇒ all rows of the `Verification` table = `pass`.
7. From `Approved` onward, the content of `spec.md` changes only through the change-control procedure ([05-change-control.md](./05-change-control.md)) with an entry in `Changelog`; otherwise the agent only changes the `status`/`approved` fields.
8. Before ending a turn, the statuses in `tasks.md` and `spec.md` reflect the actual state of the work.

Additional consistency rules the `spec-status` skill checks: a `to-tests-handoff.md` must not exist while the spec is `Draft`/`Approved`.

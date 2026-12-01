# 04 — Workflow

`Draft → Approved → In progress (⇄ Blocked) → Verification (acceptance → tests) → Done`. The developer types four commands — `approve <id>`, `implement <id>`, `accept <id>`, `done <id>` — plus the optional `handoff <id> <template>`.

## The seven steps

1. **Create** — skill `spec-new` → `Draft`. Prerequisites (`P#`) and Open questions (`Q#`) are surfaced here, before any code. `spec-audit` (mode plan) runs last and turns its findings into `P#`/`Q#`.
2. **Approve** — the developer resolves every `Q#` and `P#`, then writes `approve <id>`. `spec-audit` (mode plan) runs again; any new finding refuses the approval. The agent checks the `Approved` entry criteria ([03-status-model.md](./03-status-model.md)) before writing `Approved`; if unmet, it refuses and lists what is missing.
3. **Implement** — skill `spec-implement`. Its first action is setting `In progress`. Each task is implemented without new tests and ends with the **Task check** ([06-tasks-and-checks.md](./06-tasks-and-checks.md)) — lint and format only, no type check and no test runs. Stops → `Blocked`.
4. **Code audit and End check** — when every implementation task is done, `spec-audit` (mode code) runs on the changed files; accepted proposals become fix tasks. Then the **End check** runs once: the project type check and the existing tests related to the changed files. Failures become fix tasks.
5. **Verification — acceptance.** The agent sets `Verification` and asks the developer to check the solution (one how-to-check line per AC). Problems → fix tasks, back to `In progress`. The developer writes `accept <id>`.
6. **Verification — tests.** Only after `accept <id>`: the agent writes the unit tests for the accepted behaviour, proves the `auto` rows with test evidence, runs the **full gate**, and asks for `done <id>` — offering the optional `to-tests-handoff.md`.
7. **Done** — the developer writes `done <id>`; the agent never sets `Done` on its own.

## State diagram

```
            spec-new                approve <id>            implement <id>
  (none) ─────────────▶ Draft ─────────────────▶ Approved ─────────────────▶ In progress
                          │                        │                          │     ▲  ▲
                          │ user                   │ user                     │     │  │ fix tasks
                          ▼                        ▼                 blocker  │     │  │ (fail at acceptance / in tests)
                       Abandoned                Abandoned                     ▼     │  │
                                                                           Blocked ─┘  │
                                                                                       │
                      all impl. tasks done + code audit resolved + End check clean     │
  In progress ───────────────────────────────────────────────────────────────▶ Verification
                                                                                 │  ▲
                                                        acceptance (manual rows) │  │
                                                 accept <id> → Tests (auto/GATE) │  │
                                                                                 ▼  │
                                                                    all rows pass ──┘ (problem → In progress)
                                                                                 │
                                                                          done <id> (user)
                                                                                 ▼
                                                                               Done (immutable)
```

## Who acts when

| Phase | Agent | Developer |
| --- | --- | --- |
| Draft | explores, drafts spec and tasks, runs plan audit, lists `P#`/`Q#` | answers `P#`/`Q#`/`A#`, decides `proposed` ADRs, `approve <id>` |
| Approved | waits | `implement <id>` |
| In progress | task loop, Task checks, code audit, End check | resolves blockers, decides audit proposals |
| Verification (acceptance) | acceptance request with how-to-check lines | checks the solution, reports problems or `accept <id>` |
| Verification (tests) | writes tests, evidence, full gate | `handoff <id> <template>` (optional), `done <id>` |

## Resuming work

A spec is resumed by `implement <id>`, `continue <id>` or "resume the spec". The agent re-reads the spec files, checks the invariants, runs a **reality check** (which task files already changed on the branch), and continues from the `in progress` task or the first `todo`. It never redoes `done` tasks and never marks work `done` silently. Details: [spec-implement](../../.cursor/skills/spec-implement/SKILL.md).

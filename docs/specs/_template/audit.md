---
spec: ./spec.md
last_run:
---

> **Spec:** [spec.md](./spec.md) · **Tasks:** [tasks.md](./tasks.md) · **Skill:** [`spec-audit`](../../../.cursor/skills/spec-audit/SKILL.md)

Audit archive (`spec-audit`) — never an input to implementation or Verification. Findings go to `spec.md` (`P#`/`Q#`/Technical notes), to `tasks.md` (Notes / Decisions, fix tasks from the code audit) or to ADRs (with the developer's consent); this file only records them.

# Audit — <id>

## Runs

One row per run, newest at the bottom.

| Run | Date       | Mode        | Trigger                                     |
| --- | ---------- | ----------- | ------------------------------------------- |
| 1   | YYYY-MM-DD | plan / code | spec-new / approve / audit <id> / implement |

## Sketch

The sketch from the last `plan` run — a separate block per task. It is not a contract. Every step names a concrete API (a repo symbol or a library API); "redirect" or "store utilities" without a name is not a step.

### T1 — <task>

- Files: …
- Steps: <navigation / data read-write / state change> → <exact API>
- Context: <code outside the UI layer: where it gets the router / store / i18n from> or "—"
- Cross-cutting artifacts: …

## Findings

| A#  | Check                                     | Item        | Evidence                                    | Outcome                    |
| --- | ----------------------------------------- | ----------- | ------------------------------------------- | -------------------------- |
| A1  | ADR / Reuse / Library-native / Simplicity / Product documentation | T1 / `path` | ADR-NNNN §… / `path:line` / docs URL (vX.Y) / `PROJECT-SPEC.md` §n | → P1 / → T<n> / → ADR-NNNN |

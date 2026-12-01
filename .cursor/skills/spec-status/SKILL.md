---
name: spec-status
description: Read-only status of the current spec in docs/specs/ — status, task and verification progress, current task, blockers, invariant violations, open P#/Q#/A#, audit state, and the proposed ADRs it waits for. Never edits files and never scans other specs. Use for "spec status", "where are we with <id>", "what is blocking the spec".
---

# Spec status — the current spec

Read-only. Never edit any file. Statuses, entry criteria and invariants: the Status tables in `docs/sdd/03-status-model.md`. File tools: `node scripts/sdd.mjs …` — they print facts; you apply the rules.

**One spec only.** Never scan or report other specs. Other specs are a reference while gathering knowledge, or a last resort for an earlier decision after the accepted ADRs and the code — never part of this status.

1. **Find the current spec.** The id the developer names; otherwise `node scripts/sdd.mjs list --ticket <KEY>` with the ticket key of the task at hand; one result → that spec. No key, no result or several → `node scripts/sdd.mjs list --active` and ask which one. Never pick one silently.
2. **Gather the facts** for that `<id>`:
   - `node scripts/sdd.mjs fields <id> spec` — title, status, owner, ticket, created, approved;
   - `node scripts/sdd.mjs table <id> tasks` — tasks `done`+`dropped` / total, the current task (`in progress` or `blocked`, with Notes);
   - `node scripts/sdd.mjs table <id> verification` — rows `pass` / total, which `manual` rows are not `pass`;
   - `node scripts/sdd.mjs items <id> P --open`, `node scripts/sdd.mjs items <id> Q --open` — open prerequisites and questions;
   - `node scripts/sdd.mjs table <id> runs` and `node scripts/sdd.mjs table <id> findings` — the last audit run (`plan`/`code` + date) or none; `A#` not resolved;
   - `node scripts/sdd.mjs find <id> "proposed"` and `node scripts/sdd.mjs adrs <ADR-NNNN …>` — the ADRs this spec raised that are still `proposed` (real ids only; the Prerequisites intro's template `ADR-NNNN` hit does not count);
   - `node scripts/sdd.mjs find <id> "End check: clean"` — when the status is `In progress` or `Verification`;
   - `node scripts/sdd.mjs find <id> "Status: proposal"` — a hit in `to-tests-handoff.md` means the handoff exists.
3. **Apply the rules** from the Status tables to those facts:
   - every invariant (at most one `in progress`; no task beyond `todo` while `Draft`/`Approved`; `Verification` ⇒ implementation tasks `done`/`dropped` and no pending `proposed` ADR; `TT` beyond `todo` or an `auto` row `pass` ⇒ every `manual` row `pass`; `Done` ⇒ every row `pass`; a blocked task ⇒ spec `Blocked`) and a `to-tests-handoff.md` while `Draft`/`Approved`;
   - for `Verification` the phase — `acceptance` (a `manual` row not `pass`), `tests` (accepted, `TT` not `done`) or `awaiting done` (every row `pass`);
   - what the next status needs (its entry criterion) and who acts: the developer (`approve`, `accept`, `done`, an answer to a `P#`/`Q#`/`A#`/ADR) or the agent.
4. **Reply** with one status block for that spec: id and title, status, owner; tasks and the current task; verification and phase; open `P#`/`Q#`/`A#`; last audit; proposed ADRs waiting; invariant violations first, if any; then what the next status needs and from whom.

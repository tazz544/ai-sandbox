---
name: spec-implement
description: Implement an approved spec from docs/specs/ — sets In progress first, implements tasks with a Task check after each, runs the code audit and the End check, hands the solution to the developer for acceptance, writes the unit tests after "accept <id>", runs the full gate and asks for "done <id>"; writes the to-tests handoff only on "handoff <id> <template>". Use for "implement <id>", "continue <id>", "resume the spec", "accept <id>", "handoff <id>", "done <id>", verification results.
---

# Implement an approved feature spec

Procedure: the SDD process documents in `docs/sdd/` (`04-workflow.md`, `05-change-control.md`, `06-tasks-and-checks.md` — Task check, End check, Tests). Statuses and invariants: the Status tables in `docs/sdd/03-status-model.md`. Project rules: `AGENTS.md` and `docs/sdd/README.md` (commands, area rules, component defaults, vertical slice). File tools: `node scripts/sdd.mjs …` — they print facts and make the one change they name; every rule and decision here is yours.

**Status changes go through the tools:** `node scripts/sdd.mjs set-field <id> spec status <Status>` for the spec; `node scripts/sdd.mjs set-cell <id> tasks <T#> Status <status>` for a task; `node scripts/sdd.mjs set-cell <id> verification <row> Status <status>` and `node scripts/sdd.mjs set-cell <id> verification <row> "Checked by" <name> --today` for Verification rows. Evidence lines, Notes and new rows (fix tasks) are edited with the file tools, in place.

If no spec was named, find the current one as `spec-status` step 1 does (`list --ticket <KEY>`, otherwise `list --active` and ask). Other specs are a reference only (T0: the reference implementation), or a last resort for an earlier decision after the accepted ADRs and the code.

`<TARGET>` below = the merge-request target branch — `origin/main` unless the developer names another. T0 records it.

## Start / resume

1. Read `spec.md` and `tasks.md` fully, then the ADR index and the ADRs cited in `spec.md` → `ADRs:`.
2. Check the invariants from the status table against `node scripts/sdd.mjs table <id> tasks`, `node scripts/sdd.mjs table <id> verification` and `node scripts/sdd.mjs fields <id> spec`. Any violation → stop and report; do not repair silently.
3. Status:
   - `Approved` → **set `status: In progress` now, before any task.** This is the first change of the run.
   - `In progress` → continue.
   - `Blocked` → confirm with the user that the blocker is resolved, then set `In progress`.
   - `Verification` → go to "Acceptance" or "Tests", whichever the Verification table says is next.
   - Any other status → stop and report it.
4. **Reality check:** for every `todo` / `in progress` task, check whether its `Files` were created or changed on this branch: `node scripts/sdd.mjs changed <TARGET>` lists every changed path (committed, uncommitted, untracked); a task's file counts when a listed path equals it or lies under a folder its `Files` cell names. No `<TARGET>` in T0 yet → ask for it first. Work that looks already done → report it with the evidence and ask whether to mark it `done` — never redo it, never mark it silently.
5. **Spec created before the acceptance-then-tests flow** (no `TT` row): add `TT` before `TN` (`Covers` = the `auto` ACs) and record why in `Notes / Decisions`. T0 `done` without its Notes lines → write them now; do not reopen T0.
6. Resume from the task table: continue the `in progress` row, otherwise take the first `todo`. Never redo `done` tasks.

## T0 — Preflight

T0 is `done` only when `Notes / Decisions` contains these dated lines (no line → T0 is not done):

- `<TARGET>`: the merge-request target branch (ask once if unknown);
- Reference implementation: the path(s) copied, checked against the accepted ADRs;
- ADRs read: ids;
- `PROJECT-SPEC.md` sections read: the ones `spec.md` → Technical notes → `Product documentation:` cites;
- Design boards read: the ones `spec.md` → Technical notes → `Design:` cites — read as `.design/board-<n>.html` (no UI → "—");
- Stack-specific End check inputs, if any (e.g. the path of a renderability test file);
- every `P#` resolved, no `proposed` ADR of this spec pending.

## Per-task loop

1. Set the task `in progress`.
2. Implement it as **one vertical slice**: follow the reference implementation from T0, apply the accepted ADRs cited in `spec.md` (and any other whose tags touch the task) and the binding area rules literally, the component defaults by default. A deviation from a default → record it with a reason in `Notes / Decisions`. Before writing Next.js code, read the relevant guide in `node_modules/next/dist/docs/` (`AGENTS.md`).
   - **A task that builds UI follows its board** (`.design/board-<n>.html`): layout, spacing, colours, typography, icons and texts as drawn — as theme variables, texts in `src/shared/texts.ts` and shadcn/ui controls, not as copied inline styles (`docs/sdd/README.md` → Design). The board does not show what the task needs → stop and ask; never invent the design.
   - **Use the API the audit sketch names** for every navigation, data access and state change. Need something else, or the sketch names nothing → stop and ask; never fall back to a lower-level API where the framework, the store or another installed library provides one.
   - **Nearest pattern contradicts an accepted ADR** (or is listed in an ADR's State as a deviation) → do not copy it. Set the task `blocked` (Notes: "pattern vs ADR-NNNN"), the spec `Blocked`, and ask: follow the ADR, or change the ADR.
   - **New pattern** — something no accepted ADR covers (a new way to link, fetch, style, structure or name; a new dependency; code outside the usual layer that navigates or reads global state) → `blocked` (Notes: "awaiting ADR-NNNN"), spec `Blocked`; draft a `proposed` ADR and its index row and ask. Continue only after the developer's decision.
3. A file consumed by a generator added, renamed or moved → regenerate the generated artifact; never edit it by hand.
4. **No tests and no type check per task.** Unit tests for this spec are written in the Tests step, after acceptance. The type check and the existing tests run once, in the End check.
5. Run the **Task check** (`npm run lint:files --`, `npm run format:files --`) on the files this task changed. Clean → set the task `done`. A failing step → fix it inside the task and re-run; the same step fails twice for the same reason → task `blocked`, spec `Blocked`, ask.
6. The `tasks.md` update for a task (and `spec.md`, if changed) goes into the same commit as that task's code — when the developer commits; never commit unless asked.
7. Conflict with the spec, an accepted ADR, a binding area rule or the codebase → change control. Never work around it.
8. The only ADR files you create are `proposed` ones with their index row; never change an `accepted` ADR without the developer's consent. A cross-cutting finding is a `→ promote` note.
9. Before ending the turn, even mid-task: the statuses in both tables and in `spec.md` reflect reality — re-read them with `node scripts/sdd.mjs table <id> tasks` / `node scripts/sdd.mjs table <id> verification` and check the invariants once more.

## Code audit and End check — entering Verification

When every implementation task (all but `TT` and `TN`) is `done`/`dropped`:

1. Run `spec-audit` (mode code) on the changed-file set against `<TARGET>` (`node scripts/sdd.mjs changed <TARGET>`). Findings → stop and ask per `spec-audit` → Mode: code. Accepted code proposals become fix tasks: run them through the per-task loop, then continue. A `proposed` ADR raised by this spec still pending → stay `In progress`.
2. Run the **End check** on the changed-file set: `npm run typecheck`, then `npm run test:related -- <CODE>` (`<CODE>` = the paths `node scripts/sdd.mjs changed <TARGET> --code` prints), plus any stack-specific check recorded in T0. A failure → a fix task through the per-task loop, then the whole End check again; the same failure twice → `blocked`, spec `Blocked`, ask. Clean → a dated `End check: clean` line in `Notes / Decisions`.
3. Check the `Verification` entry criteria from the status table yourself: `node scripts/sdd.mjs table <id> tasks` (every implementation task `done`/`dropped`), `node scripts/sdd.mjs table <id> runs` (a `code` run) and `node scripts/sdd.mjs table <id> findings` (no open `A#`), `node scripts/sdd.mjs find <id> "proposed"` + `node scripts/sdd.mjs adrs <ADR-NNNN …>` (no pending `proposed` ADR; real ids only, not the template's `ADR-NNNN`), `node scripts/sdd.mjs find <id> "End check: clean"` (the dated line). Not met → stay `In progress` and resolve what is missing.
4. Set `status: Verification` and report — the **acceptance request**:
   - what was built, task by task, in two or three lines;
   - **how to check it**: one line per AC (`auto` and `manual`) — where to click or what to call, and what must happen; for an AC against the design, the board to compare with (open `docs/design.html` in a browser) and any deliberate difference;
   - the code-audit result (findings and outcomes), the End check result (type errors listed outside the changed files, assertions updated for deliberately changed behaviour), `→ promote` notes;
   - "Check the solution, report problems or reply `accept <id>`."

## Acceptance (Verification, before tests)

- The developer reports problems → record each as `fail` in its Verification row with a description in `Notes / Decisions`, add fix tasks (`T<next>`, `todo`), set `status: In progress` and continue the loop; afterwards run the End check again and re-enter Verification with a new acceptance request covering the fixed rows. A problem that shows the spec itself is wrong → change control.
- Review comments (design nits, small UI tweaks) from one round → **one** task `T<next> Review fixes — round <k>` with the items as a checklist in `Notes / Decisions`, not one task per comment.
- **`accept <id>`** → set every `manual` row `pass` with "Checked by: <developer> (YYYY-MM-DD)" (rows the developer reported separately keep their reported result), then go to Tests. Never start Tests without `accept <id>`.

## Tests (Verification, after `accept <id>`)

1. Set `TT` `in progress`. Write the unit tests: one or more tests per `auto` AC, plus the unit test of every new component, hook and util (`docs/sdd/README.md` → Component and code defaults: tests live next to the file they test). **Test files only.**
   - Each test asserts the **observable outcome** the AC names — the URL the user lands on, the text rendered, the request sent, the value a domain function returns — not only that an internal function was called.
   - Every test title starts with the `FR-`/`NFR-` id it proves (from the `R#` its AC points to): `it('FR-03: 95 km daje 11 punktów')`. A weather rule is tested at its threshold boundaries (at the threshold the milder status wins). Route handler tests run on `MockWeatherProvider`.
   - An AC that only an end-to-end run can prove → a Playwright test in `e2e/`, run with `npm run build`, then `npm run test:e2e`; its evidence is the passed line of the Playwright reporter.
   - A test needs a production-code change → stop. A pure refactor for testability (no behaviour change) → show the exact change and apply it only after the developer's OK; record it in `Notes / Decisions`. A behaviour change, or a test that exposes a bug → the AC row `fail`, a fix task, `TT` back to `todo` (keep the tests written so far), `status: In progress`; after the fix, the affected rows go back to `pending` and are re-accepted, then Tests resume.
2. Run the Task check on the test files, then `npm run test:files -- <the new test files>` (verbose reporter). For each `auto` row write the evidence: the passed line as printed, without the pass mark and the duration (`file > describe > … > title`). It must match exactly one passed line — two tests with the same full path → rename one. Then `pass`.
3. Run the full gate: `npm run gate`. Pass → `GATE` `pass`, "Checked by: agent (YYYY-MM-DD)". A failure in a file this spec changed → fix it (test files freely; production code per step 1). A failure only in files this spec did not change → `GATE` stays `pending`; report it and let the developer decide.
4. Set `TT` `done`. `TN` stays `todo` — the test handoff is written only on request.
5. Every Verification row `pass` → report: tests added (files, AC → test), gate result, refactors applied, `→ promote` notes, and **ask**: "All checks pass — reply `done <id>` to close the spec, or first `handoff <id> <template>` if you want a `to-tests-handoff.md` proposal." Never set `Done` yourself.

## `handoff <id> <template>`

Verification with every `auto` row and `GATE` `pass` → read only the named template, write `to-tests-handoff.md`, set `TN` `done`, and ask for `done <id>` again. No template named → ask for it. Earlier → refuse and say when it becomes possible.

Writing rules for `to-tests-handoff.md`:

- Exactly the sections, in the order, of the template the developer named — read it each time; do not invent a layout and do not copy the template into the agent configuration. Never reuse a template from an earlier spec.
- Sources: Summary, Requirements, `manual` ACs (as test scenarios), Out of scope, test-relevant `Notes / Decisions`, known limitations.
- First line after the header links: `Status: proposal — to be reviewed by the developer before handing to QA.`
- Written → `TN` `done`. Not requested by `done <id>` → `TN` `dropped` (Notes: "handoff not requested").

## `done <id>`

From `node scripts/sdd.mjs table <id> verification` and `node scripts/sdd.mjs table <id> tasks`: all Verification rows `pass` (every `auto` row with its test line as evidence) and every task except `TN` `done`/`dropped` → if `TN` is still `todo`, set it `dropped` (Notes: "handoff not requested"); then `node scripts/sdd.mjs set-field <id> spec status Done`. Otherwise refuse, list what is missing, and change nothing.

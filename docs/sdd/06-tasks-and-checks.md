# 06 — Tasks, checks and tests

Single source for: vertical slices, the Task check (after every task), the changed-file set, the End check (once, before `Verification`), the Tests step (after acceptance) and the full gate.

## Check commands

Every check is a **script in `package.json`**, mapped once in [README.md → Commands](./README.md#commands):

| Command | Role | Scope |
| --- | --- | --- |
| `npm run lint:files --` | lint (ESLint) | a list of source files |
| `npm run format:files --` | format check (Prettier) | a list of files |
| `npm run format:files:fix --` | format fix (Prettier) | a list of files |
| `npm run typecheck` | project type check (`next typegen`, then `tsc --noEmit`) | whole project (cannot be limited to files) |
| `npm run test:related --` | the existing tests related to given source files (Vitest) | a list of source files |
| `npm run test:files --` | run given test files with the verbose reporter (Vitest) | a list of test files |
| `npm run test` | all unit and integration tests with the coverage report (Vitest); fails below 90% coverage of `src/domain/**` | whole project |
| `npm run test:e2e` | the end-to-end tests (Playwright) on the production build, with the mock weather provider | whole project |
| `npm run gate` | everything CI runs: type check, all tests with coverage, lint, format check, build, end-to-end tests | whole project |

Rules for writing them (they make the commands reproducible and allowlist-friendly — see [appendix-ide-constraints.md](./appendix-ide-constraints.md)):

- file arguments are listed explicitly after `--`, separated by spaces, with forward slashes;
- a path containing shell-special characters goes in single quotes — in this project that is every dynamic segment and route group: `'src/app/blog/[slug]/page.tsx'`, `'src/app/(marketing)/page.tsx'`;
- one command per call: never chain, pipe or redirect check commands; never run a check through an ad-hoc package runner (`npx …`) when a project script exists.

## Tasks

- **One task = one vertical slice.** A slice includes every artifact the stack requires for the feature piece to be complete — never split them across tasks. What that means in this project: [README.md → Vertical slice](./README.md#vertical-slice). The **unit test is not part of the slice**: it is written in the Tests step, after acceptance.
- Type correctness is checked **once for the whole spec**, in the End check — not per task.
- A task that adds, renames or moves a file consumed by a generator includes regenerating the generated artifact; generated files are never edited by hand. The generated artifacts of this project: [README.md → Generated artifacts](./README.md#generated-artifacts).
- Every `R#` is covered by at least one task (`Covers` column); every `auto` AC is covered by the `TT` task.
- Tasks carry **no commands** — the checks are defined here, not in `tasks.md`.
- The task list stays small (~10 tasks); otherwise propose splitting into several specs.

Fixed rows in `tasks.md`:

| Row | Purpose |
| --- | --- |
| `T0` | Preflight: read the ADR index and the cited ADRs, the area rules, the cited sections of `PROJECT-SPEC.md`, the cited boards of `docs/design.html`; record `<TARGET>`, the reference implementation, the ADRs, `PROJECT-SPEC.md` sections and design boards read, and that every `P#` is resolved in `Notes / Decisions` |
| `T1..Tn` | Implementation slices |
| `TT` | Unit tests — only after `accept <id>`; `Covers` = every `auto` AC |
| `TN` | `to-tests-handoff.md` proposal — only on `handoff <id> <template>`; otherwise `dropped` at `done <id>` |

## Task check

Runs **after every task**, before it is set `done` — also for fix tasks and for `TT`. Scope: the files this task created or changed (deleted files excluded); `CODE` = the source files among them.

| Step | Command | Notes |
| --- | --- | --- |
| Lint | `npm run lint:files -- <CODE>` | |
| Format | `npm run format:files -- <files>` | a failure → `npm run format:files:fix -- <those files>`, then re-check |

- Skip a step whose file list is empty (an empty list may make the linter run on the whole project).
- A failing step → fix it inside the task, re-run the check. The same step fails twice for the same reason → task `blocked`, spec `Blocked`, ask the developer.
- **Run nothing else between tasks** — no type check, no tests, no project-wide lint — unless the developer asks.

## Changed-file set

Input of the code audit, the End check and the reality check on resume. Everything the branch changed against `<TARGET>` (the merge-request target branch, recorded in T0) — committed tasks included — plus uncommitted and untracked files, deleted files excluded.

- `node scripts/sdd.mjs changed <TARGET>` — every path; `node scripts/sdd.mjs changed <TARGET> --code` — the source paths.
- Never build the set with ad-hoc `git diff` / `git log` / `git ls-files` pipelines in the terminal — the tool does it reproducibly ([08-tooling.md](./08-tooling.md)).

## End check

Runs **once**, when every implementation task is `done`/`dropped` and the code audit is resolved — before the spec enters `Verification`, so the developer accepts code that type-checks and keeps the existing tests green. Scope: the changed-file set; `CODE` = its source files.

| Step | Command | Notes |
| --- | --- | --- |
| Types | `npm run typecheck` | project-wide; errors in changed files block, others are listed in the report for the developer |
| Existing related tests | `npm run test:related -- <CODE>` | the tests that already exist for the changed code stay green |
| Stack-specific renderability checks (optional) | `npm run test:files -- <check file recorded in T0>` | only when the project has such a check (e.g. a "every story renders" test) and the spec touched the relevant artifacts |

- A failing **existing test**: a regression → fix the code. The test asserts behaviour this spec deliberately changes (an `R#`/`AC#` says so) → update only those assertions to the spec's behaviour and record it in `Notes / Decisions`. **Never delete or skip a test to get green.**
- A failure → a fix task (`T<next>`) through the per-task loop, then the whole End check again. The same failure twice for the same reason → task `blocked`, spec `Blocked`, ask the developer.
- Clean → a dated `End check: clean` line in `Notes / Decisions`.

## Tests (Verification, after `accept <id>`)

The developer has accepted the behaviour; the tests lock it in.

- **Scope:** every `auto` AC (one or more tests each) and the unit test of every new component, hook and util (per the [component and code defaults](./README.md#component-and-code-defaults)). **Test files only.**
- **What a test asserts:** the observable outcome the AC names — the URL the user lands on, the text rendered, the request sent, the value a domain function returns. A test that only checks that an internal function was called does not prove an AC.
- **Test titles start with the product requirement id** the test proves — `it('FR-03: 95 km daje 11 punktów')` — taken from the `R#` the AC points to ([README.md → Area rules](./README.md#area-rules)). A weather rule is tested at its threshold boundaries.
- **Coverage:** `src/domain/**` stays at 90% or more (NFR-09); `npm run test`, part of the full gate, fails below it.
- **End-to-end test:** the one test of the main path (NFR-09) lives in `e2e/` and belongs to the spec that completes that path. It is written in this step like the unit tests and run with `npm run test:e2e` after `npm run build`; the evidence of an AC it proves is its passed line from the Playwright reporter.
- **Production code needed for a test:** a pure refactor (no behaviour change) only with the developer's OK; a behaviour change or a bug found → `fail`, fix task, `In progress`, re-acceptance of the affected rows.
- **Evidence:** run `npm run test:files -- <new test files>` (verbose reporter); each `auto` row gets the passed line as printed (`file > describe > … > title`, without the pass mark and duration), matching **exactly one** passed line — two tests with the same full path → rename one.
- **Full gate:** `npm run gate`, run by the agent at the end of the Tests step; its result is the `GATE` row. Failures only in files the spec did not change → `GATE` stays `pending`, the developer decides.

## Summary — what runs when

| Moment | What | Scope |
| --- | --- | --- |
| After every task | Task check: lint, format | the task's files |
| Once, all implementation tasks done | Code audit, then End check: type check, related existing tests | changed-file set |
| After `accept <id>` | New unit tests + their Task check + evidence run | test files |
| End of Tests step | Full gate | whole project |

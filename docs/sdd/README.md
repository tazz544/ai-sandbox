# Spec-Driven Development (SDD) in this project

How feature work is done here with an AI coding agent: from an explicit, reviewed specification instead of an ad-hoc prompt. This file is the entry point — the process itself is in the numbered documents, the project-specific values are in the sections below.

## Five-minute introduction

- A **spec** is a folder with a permanent ID (`YYYY-MM-DD-HHMMSS-<kebab-name>` — the date and time of creation, so the folders sort in the order they were created) in `docs/specs/`, holding `spec.md` (what & why), `tasks.md` (how & progress) and, when they are created, `audit.md` and `to-tests-handoff.md`.
- A spec moves through fixed statuses: `Draft → Approved → In progress (⇄ Blocked) → Verification → Done`. The agent moves it forward; the developer gates it with five commands: `approve <id>`, `implement <id>`, `accept <id>`, `handoff <id> <template>` (optional), `done <id>`.
- From `Approved` on, the body of `spec.md` is frozen; changes go through **change control** with a Changelog line and the developer's consent.
- Work is split into **vertical-slice tasks**. After every task a cheap **Task check** (lint + format on the task's files) runs; once before `Verification` the **End check** (type check + existing related tests) runs; **unit tests are written only after the developer accepts the behaviour**; the **full gate** closes the Tests step.
- Cross-cutting decisions are **ADRs** in `docs/adr/` (`proposed` by the agent, `accepted` only by a developer); feature-local decisions are dated notes in `tasks.md`.
- An **audit** runs twice: on the plan (before approval) and on the code (end of implementation). Every finding cites evidence and stops to ask the developer.
- **Tools report facts; skills decide.** The CLI `node scripts/sdd.mjs` reads and writes the mechanical parts of spec files; the agent skills own the flow and every decision.

## Files

| File | Content |
| --- | --- |
| [01-overview.md](./01-overview.md) | Purpose, roles, developer commands, lifecycle, when a spec is required, sources of truth |
| [02-spec-layout.md](./02-spec-layout.md) | Folder layout, ID rules, files, front matter, traceability IDs, header links, git rules |
| [03-status-model.md](./03-status-model.md) | **The Status tables**: spec / task / verification statuses, entry criteria, invariants |
| [04-workflow.md](./04-workflow.md) | The seven workflow steps and the state diagram |
| [05-change-control.md](./05-change-control.md) | Freezing from `Approved`, the change procedure, Changelog, `Done` is immutable, related specs |
| [06-tasks-and-checks.md](./06-tasks-and-checks.md) | Vertical slices, Task check, changed-file set, End check, Tests, full gate |
| [07-decisions-and-adr.md](./07-decisions-and-adr.md) | Feature-local notes vs ADRs, `proposed → accepted`, `→ promote` |
| [08-tooling.md](./08-tooling.md) | Contract and command catalogue of the spec CLI `node scripts/sdd.mjs` |
| [appendix-ide-constraints.md](./appendix-ide-constraints.md) | Shell-safe arguments and allowlist entries for running the checks unattended |

Where the rest lives:

| What | Where |
| --- | --- |
| Specs and their templates | [`docs/specs/`](../specs/), [`docs/specs/_template/`](../specs/_template/) — the templates are never edited |
| ADRs, their index and template | [`docs/adr/README.md`](../adr/README.md), [`docs/adr/_template.md`](../adr/_template.md) |
| Agent skills | `.cursor/skills/spec-new`, `spec-implement`, `spec-audit`, `spec-status` |
| Spec CLI | [`scripts/sdd.mjs`](../../scripts/sdd.mjs) |
| Agent guidelines | [`AGENTS.md`](../../AGENTS.md) |
| Product documentation | [`PROJECT-SPEC.md`](../../PROJECT-SPEC.md) |
| Design | [`docs/design.html`](../design.html); its boards unpacked for reading in `.design/`, by [`scripts/design.mjs`](../../scripts/design.mjs) |

## Product documentation

[`PROJECT-SPEC.md`](../../PROJECT-SPEC.md) (HeliRoute, written in Polish) says **what** is built; a spec says how one piece of it is delivered.

| Section | Content | Ids |
| --- | --- | --- |
| §2 | Glossary | — |
| §4 | Functional requirements | `FR-01` … `FR-08` |
| §5 | Weather rules, thresholds, the assessment algorithm | `R-VIS`, `R-CEIL`, … |
| §6 | Architecture, stack, request flow, directory structure | — |
| §7 | Data model, endpoints, error format | — |
| §8 | Data sources, cache and limits, demo mode | — |
| §9 | Non-functional requirements | `NFR-01` … `NFR-11` |
| §10 | Design guidelines: views, states, components, status labels | — |
| §12 | Risks, open questions, decisions made, the feature split, rules for agents | `F1` … `F7` |

How specs use it:

- **One spec per feature, in this order** (§12), unless the developer says otherwise:

  | Feature | Scope | Covers |
  | --- | --- | --- |
  | F1 | Route geometry: great circle, distance, course, sampling, ETA | FR-03 |
  | F2 | Rule engine: the rules of §5, status aggregation, reason sorting, built-in profiles | FR-05, FR-07 (logic) |
  | F3 | Weather providers: the `WeatherProvider` interface, the mock first, then Open-Meteo and AviationWeather | FR-04 |
  | F4 | API: route assessment, place search, nearest station, error format, rate limit | §7 |
  | F5 | Planner UI: the form, the map with A and B, the empty, validation and loading states | FR-01, FR-02 |
  | F6 | Result view: verdict card, reasons, coloured map, route profile, table, segment details | FR-06 |
  | F7 | Profiles and sharing: threshold editor in localStorage, state in the URL | FR-07, FR-08 |

- **Trace to it.** Every `R#` of a spec ends with the `FR-` / `NFR-` ids it delivers, in parentheses: `R1. … (FR-03)`. A requirement that no id in `PROJECT-SPEC.md` covers is new scope → a `Q#`, not a silent addition. The id families do not overlap: `R1` is a requirement of one spec, `R-VIS` a weather rule, `FR-03` a product requirement.
- **Link, do not restate.** Types, thresholds, error codes, labels and texts are taken from the document literally; a spec cites the section instead of copying it.
- **Unclear or contradictory** → a `Q#` in the spec **and** the same question as a checkbox item under §12 → "Otwarte pytania" — never a guess. When the developer answers, the `Q#` is resolved and the checkbox ticked.
- **The agent changes `PROJECT-SPEC.md` only there** (the open-questions list) and, in a task that adds a weather rule, in the table of §5. Any other change is the developer's.
- **It disagrees with an accepted ADR** → a `P#` "follow ADR-NNNN or `PROJECT-SPEC.md` §n?" — the developer decides.

## Design

[`docs/design.html`](../design.html) shows how the application **looks**. `PROJECT-SPEC.md` §10 names the views, states and components; the design draws them — five boards, each 1440 px wide, in the dark theme, set in IBM Plex Sans and IBM Plex Mono.

| Board | Title | Shows | For |
| --- | --- | --- | --- |
| 1 | Planer (formularz) | The header and the safety banner, the route form (A and B, flight parameters, minima profile), the map with the route before the assessment | F5 |
| 2 | Wynik oceny (Nie lecieć) | The verdict card, the reasons, the profile selector, the data sources, the coloured map, the route profile chart, the points table | F6 |
| 3 | Szczegóły odcinka | The segment drawer: parameters against thresholds, how the ceiling was estimated, the source data | F6 |
| 4 | Profile minimów | The profiles modal: the profile list, the threshold editor, the effect on the current result | F7 |
| 5 | Stany i komponenty | The verdict card variants (states 5 and 6 of `PROJECT-SPEC.md` §10), the planner states 1, 3, 4, 7 and 8, the status semantics, `SourceBadge` | F5, F6, F7 |

How to read it:

- **A person** opens `docs/design.html` in a browser (it needs JavaScript; the fonts load from Google Fonts).
- **The agent** reads `.design/board-<n>.html` with the file tools. The source file stores every board compressed, so it cannot be read or searched directly; `.design/` holds the same boards unpacked by `node scripts/design.mjs`. The folder is part of the repository and is committed together with `docs/design.html`: whoever changes the design runs the script in the same change. It is never edited by hand.
- A board is plain HTML with inline styles: no class names and no named tokens. Left over from the export tool, and not part of the design: the `<x-dc>`, `<helmet>` and `<dc-import>` tags, `sc-if` attributes, `{{ … }}` placeholders (their values are in the `<script type="text/x-dc">` at the end of the board) and the links between boards (`Wynik.dc.html`, …). Boards 3 and 4 are drawn over board 2.

How specs use it:

- **Cite the boards.** A spec that builds UI names its boards in Technical notes → `Design:`, and has at least one `[manual]` AC per view it builds: the view matches the board at 1440 px in the dark theme.
- **Take the look from the board literally** — layout, spacing, colours, typography, icons and the Polish texts — but build it the project's way: a colour, font or radius becomes a theme variable in `src/app/globals.css` (ADR-0007), a text goes to `src/shared/texts.ts` (ADR-0015), a basic control comes from shadcn/ui (ADR-0017). The board's inline styles and element structure are not copied into components.
- **The data on the boards is an example** (the route EPWR → EPJG, the values, the profile "Moje minima zimowe") — not a requirement and not a fixture.
- **Not on the boards:** the mobile layouts (`PROJECT-SPEC.md` §10, NFR-06), the light theme (the header has a switch to it) and state 2, "only point A chosen". A spec that needs one of them asks — a `Q#` and a checkbox under §12 "Otwarte pytania" — and never invents the design.
- **The design and `PROJECT-SPEC.md` disagree** (a text, a label, a state, a value), or the design shows something the document does not require → a `Q#`; the developer decides which one changes. What a board shows is not scope by itself.
- **The agent never changes `docs/design.html`.**

## Developer commands

What the developer types in the chat, and the skill that handles it.

| Input | Skill | Effect |
| --- | --- | --- |
| "new spec …", "write a spec for …" | `spec-new` | Creates the spec folder as `Draft`, lists `P#`/`Q#`, runs the plan audit — no implementation |
| `approve <id>` | `spec-new` | `Draft → Approved`, after the plan audit and the entry criteria |
| `implement <id>`, `continue <id>`, "resume the spec" | `spec-implement` | `Approved → In progress`, the task loop, code audit, End check, acceptance request |
| `accept <id>` | `spec-implement` | `manual` rows → `pass`; the agent writes the unit tests and runs the full gate |
| `handoff <id> <template>` | `spec-implement` | Optional: writes `to-tests-handoff.md` from the named template |
| `done <id>` | `spec-implement` | `Verification → Done` |
| `audit <id>` | `spec-audit` | An audit on demand (plan on a `Draft`, code on `In progress`) |
| `spec status`, "where are we with `<id>`" | `spec-status` | Read-only status report of one spec |

## Commands

The checks of the process, as scripts in `package.json`. Rules for calling them: [06-tasks-and-checks.md](./06-tasks-and-checks.md#check-commands).

| Role | Command | Runs |
| --- | --- | --- |
| Lint the given source files | `npm run lint:files -- <files>` | `eslint <files>` |
| Format-check the given files | `npm run format:files -- <files>` | `prettier --check <files>` |
| Format-fix the given files | `npm run format:files:fix -- <files>` | `prettier --write <files>` |
| Project type check | `npm run typecheck` | `next typegen && tsc --noEmit` |
| Existing tests related to the given source files | `npm run test:related -- <files>` | `vitest related --run <files>` |
| Given test files, verbose reporter | `npm run test:files -- <test files>` | `vitest run --reporter=verbose <test files>` |
| All unit and integration tests, with coverage | `npm run test` | `vitest run --coverage` — fails below 90% coverage of `src/domain/**` (NFR-09) |
| End-to-end tests | `npm run test:e2e` | `playwright test` on the production build (run `npm run build` first), with `WEATHER_PROVIDER=mock` |
| Full gate — everything CI would run | `npm run gate` | `typecheck`, `test`, `lint`, `format:check`, `build`, `test:e2e` |
| Spec CLI | `node scripts/sdd.mjs <command>` | [08-tooling.md](./08-tooling.md) |
| Unpack the design boards — after `docs/design.html` changed | `node scripts/design.mjs` | writes `.design/board-<n>.html` and prints the list of boards ([08-tooling.md](./08-tooling.md#the-design-tool-node-scriptsdesignmjs)) |

Other project values:

| Value | Here |
| --- | --- |
| Spec directory | `docs/specs` |
| ADR directory | `docs/adr` |
| `<TARGET>` — the merge-request target branch, recorded in T0 of every spec | `origin/main`, unless the developer names another |
| Source files (`CODE` in the checks, `changed --code`) | `.ts`, `.tsx`, `.mts`, `.cts`, `.js`, `.jsx`, `.mjs`, `.cjs` |
| Ticket field in `spec.md` | `ticket:` — an issue key, or empty |
| Language of spec files, ADRs and agent instructions | English |
| Design module (`design.md`, the `DESIGN` verification row, the `design-source` skill) | not used — the design is one project file, `docs/design.html` ([Design](#design)) |

## Vertical slice

One task builds one piece of the feature completely — everything it needs to work, in one task, **without its unit test** (tests are written after `accept <id>`):

- **A domain function** (`src/domain/`: geometry, aggregation, a profile): the function, the types it needs in `src/domain/types.ts`, and its export from the folder.
- **A weather rule:** its file in `src/domain/rules/`, its entry in the rules index, its thresholds in the built-in profiles, its message in `src/shared/texts.ts` — and, for a rule that is new, its row in `PROJECT-SPEC.md` §5.
- **A provider** (`src/infrastructure/`): the implementation of the interface together with the fixtures it reads and the place that selects it.
- **An endpoint:** the route handler under `src/app/api/`, the Zod schema of its input in `src/domain/schemas.ts`, and its error responses in the format of `PROJECT-SPEC.md` §7.
- **A component** (`src/features/<feature>/`, `src/shared/`): the component file with its prop types and its styles, its texts in `src/shared/texts.ts`, and every place that renders it.
- **A page or route segment:** the folder under `src/app/` with its `page` and the `layout`, `loading`, `error` and `not-found` files the segment needs.

A slice is never "all the types", "all the components" or "the UI without the data".

## Generated artifacts

Never edited by hand; regenerated in the task that changes their input.

| Artifact | Input | Regenerated by |
| --- | --- | --- |
| `next-env.d.ts`, `.next/types/`, `.next/dev/types/` (route types) | files added, renamed or moved under `src/app/` | `npm run typecheck` (it runs `next typegen` first), also `next dev` and `next build` — not committed |
| `package-lock.json` | `package.json` | `npm install` |
| `.design/board-<n>.html` (the design boards as readable HTML) | `docs/design.html` | `node scripts/design.mjs` — committed, in the same change as `docs/design.html` |

## Area rules

Binding — a conflict with one of them triggers change control ([05-change-control.md](./05-change-control.md)).

- **Next.js:** this version has breaking changes compared with older releases. Before writing code that uses a Next.js API, read the relevant guide in `node_modules/next/dist/docs/` and heed deprecation notices (`AGENTS.md`). Never name or use an API from memory.
- **Checks only through the project scripts** in the Commands table — never through an ad-hoc runner, never chained or piped.
- **No commits unless the developer asks.**

From `PROJECT-SPEC.md` (the developer's rules for agents, §12, and the requirements they rest on):

- **The domain is framework-free.** `src/domain` imports nothing from React or Next.js; the rule engine is a pure function without I/O (§5, §12, NFR-11). ESLint reports a violation in the Task check.
- **Glossary names are used literally** in code, types and UI (§2). Type, function and file names are English (§10).
- **The UI is Polish only**, without an i18n mechanism; every UI text and rule message lives in `src/shared/texts.ts`, none in a component (NFR-08). `GO`, `MARGINAL`, `NO_GO` and `UNKNOWN` are code values — the UI shows the labels of §10.
- **The contracts of §7 are used as written:** types in `src/domain/types.ts`, Zod schemas in `src/domain/schemas.ts`, the same schema for the form and the route handler, the error format and codes of §7.
- **External data only through `src/infrastructure/`** (the `WeatherProvider` interface); the browser calls only this application's route handlers and holds no API key (§8, NFR-10).
- **A new weather rule** = a new row in the table of §5 + a new file in `src/domain/rules/` + tests of its threshold boundaries; at a value equal to the threshold the milder status wins (§5, §12).
- **Every `FR` and `NFR` has a task and a test**, and the test title starts with the id: `it('FR-03: 95 km daje 11 punktów')` (§12).
- **An unclear spec is a question, not a guess** (§12) — see [Product documentation](#product-documentation).

**Not set up yet:** shadcn/ui is the component library (ADR-0017), but it is not initialised and its configuration (style, base colour) is not decided — see the State section of ADR-0017. The first spec that builds UI raises this as a `P#`.

A further rule other features must follow is added here (or as an ADR) by the developer's decision — typically from a `→ promote` note.

## Component and code defaults

Followed by default; a deviation is allowed with a reason recorded in `tasks.md` → `Notes / Decisions`.

- **Unit and integration tests** live next to the file they test: `<name>.test.ts` / `<name>.test.tsx`. Route handler tests run on `MockWeatherProvider` (NFR-09).
- **End-to-end tests** live in `e2e/<name>.spec.ts`.
- **Every new component, hook and util gets a unit test** — written in the Tests step, together with the tests of the `auto` ACs.
- **Imports across folders** use the `@/*` alias (it points at `src/`); imports within a folder are relative.

## Conventions

- Status tokens (`Draft`, `todo`, `pass`, …) and traceability IDs (`R#`, `AC#`, `P#`, `Q#`, `T#`, `A#`) are **fixed** and never translated; `lint` and the invariants depend on them.
- Fixed table rows: `T0` (preflight), `TT` (tests), `TN` (handoff), `GATE`.
- All dates are ISO `YYYY-MM-DD`.
- The conversation with the developer may be in any language; spec files, ADRs and these documents stay in English.

## Team agreement

- One `owner:` per spec; the owner types `approve`, `accept` and `done`.
- A merge request that changes the body of an approved `spec.md` without a matching Changelog line is rejected.
- `docs/specs/_template/` is never edited for one spec or to make `lint` pass.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Spec-Driven Development (SDD)

Feature work in this repository goes through a spec. The process is in [`docs/sdd/`](./docs/sdd/README.md) — read `docs/sdd/README.md` first; the Status tables and the invariants are in [`docs/sdd/03-status-model.md`](./docs/sdd/03-status-model.md).

- **When a spec is required:** small bugfixes and trivial changes do not need one. When it is not obvious, ask the developer before starting ("spec or no spec?") — do not guess.
- **Skills own the flow** (`.cursor/skills/`): `spec-new` ("new spec …", `approve <id>`), `spec-implement` (`implement <id>`, `continue <id>`, `accept <id>`, `handoff <id> <template>`, `done <id>`), `spec-audit` (`audit <id>`), `spec-status` (`spec status`). On one of these inputs, read the skill and follow it step by step.
- **The developer gates every status.** Never set `Approved` or `Done` without the command, never edit the body of an approved `spec.md` without consent and a Changelog line, never accept an ADR, never work around a conflict — stop and ask.
- **Spec files through the tool:** `node scripts/sdd.mjs <command>` lists, reads, searches and lints specs, lists the changed files, and sets front-matter fields and table cells ([`docs/sdd/08-tooling.md`](./docs/sdd/08-tooling.md)). Do not improvise terminal commands for these. `docs/specs/_template/` is never edited.
- **Sources of truth, in order:** accepted ADRs ([`docs/adr/README.md`](./docs/adr/README.md)) → the binding area rules (this file, `docs/sdd/README.md` → Area rules) → the component and code defaults (`docs/sdd/README.md`) → the current spec. `Done` specs are history, never a rule source.
- **What is built is in [`PROJECT-SPEC.md`](./PROJECT-SPEC.md)** (HeliRoute, in Polish): requirements `FR-`/`NFR-`, the glossary, the weather rules, the data contracts, the feature order F1–F7. Read the sections a task touches before specifying or coding it; every `R#` of a spec cites the `FR-`/`NFR-` ids it delivers. Its rules for agents are binding and listed in `docs/sdd/README.md` → Area rules: `src/domain` imports nothing from React or Next.js; glossary names literally; Polish UI texts only in `src/shared/texts.ts`, English identifiers; a new weather rule = a row in §5 + a file in `src/domain/rules/` + threshold-boundary tests; the `FR-`/`NFR-` id at the start of every test title. Unclear or contradictory → a `Q#` and a checkbox under §12 "Otwarte pytania" — never a guess ([`docs/sdd/README.md`](./docs/sdd/README.md#product-documentation)).
- **How the UI looks is in [`docs/design.html`](./docs/design.html)** — five boards (planner, result, segment details, minima profiles, states and components), desktop 1440 px, dark theme. The file stores the boards compressed: read them unpacked in `.design/board-<n>.html` — never the source file. `.design/` is committed and never edited by hand; `node scripts/design.mjs` writes it again after `docs/design.html` changed. A spec that builds UI cites its boards and takes layout, colours, typography, icons and texts from them literally, built the project's way (theme variables, `src/shared/texts.ts`, shadcn/ui). Not on a board, or different from `PROJECT-SPEC.md` → a `Q#`, never an invented design ([`docs/sdd/README.md`](./docs/sdd/README.md#design)).
- **A need no accepted ADR covers** — a new way to link, fetch, style, structure or name; a new dependency; a new top-level source folder — is not improvised: draft a `proposed` ADR and ask the developer.
- **Checks only through the project scripts**, one command per call, never chained or piped:

  | When | Command |
  | --- | --- |
  | After every task — Task check, on the task's files | `npm run lint:files -- <files>`, `npm run format:files -- <files>` (fix: `npm run format:files:fix -- <files>`) |
  | Once, before `Verification` — End check | `npm run typecheck`, `npm run test:related -- <changed source files>` |
  | After `accept <id>` — Tests | `npm run test:files -- <new test files>`, then the full gate `npm run gate` (type check, tests with coverage, lint, format, build, end-to-end tests) |

  No type check and no test runs between tasks; unit tests are written only after `accept <id>`. Paths with `[`, `]`, `(` or `)` go in single quotes.

- **Invariants** (`docs/sdd/03-status-model.md`) are checked at the start and the end of every turn of spec work; a violation is reported, not repaired silently. Before ending a turn, the statuses in `tasks.md` and `spec.md` reflect the actual state of the work.
- **Never commit unless asked.**

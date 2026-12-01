---
name: spec-audit
description: Audit a spec twice — mode plan (before approval) writes a sketch that names the concrete API of every step and checks it for ADR alignment, reuse, library-native capabilities, simplicity and agreement with PROJECT-SPEC.md and the design, findings become P#/Q#/Technical-notes edits; mode code (end of implementation) checks the changed code the same way and proposes a code or ADR change per finding. Runs at the end of spec-new, on "approve <id>", at the end of implementation, and on "audit <id>".
---

# Audit a spec — plan and code

Procedure: the SDD process documents in `docs/sdd/`. Statuses and entry criteria: the Status tables in `docs/sdd/03-status-model.md`. ADRs: `docs/adr/README.md`. Do not restate them.

The audit catches, while a fix is still cheap, a pattern that contradicts an accepted ADR, something built that the repo or an installed library already provides, and more moving parts than the job needs. Every finding stops and asks the developer.

`audit.md` (created by `node scripts/sdd.mjs add <id> audit` from `docs/specs/_template/audit.md`) is an **archive** — the sketch in it is never an input to `spec-implement`. Only the findings enter the process.

## When it runs

| Moment | Mode | Trigger |
| --- | --- | --- |
| End of `spec-new`, after the self-check, before the reply | plan | automatic |
| `approve <id>` — always, before the approval decision | plan | automatic |
| `audit <id>` on a `Draft` | plan | developer |
| `spec-implement`, when every implementation task is done | code | automatic |
| `audit <id>` on `In progress` (all implementation tasks done) | code | developer |

Nothing else triggers an audit: tasks added after approval and change-control proposals are not audited. `audit <id>` in any other status → refuse and say when the next audit runs.

## Inputs — read only what the audit needs

- `spec.md`, `tasks.md`, the existing `audit.md` (`node scripts/sdd.mjs table <id> findings` lists earlier findings).
- Other specs only as a reference implementation, or as a last resort for an earlier decision after the accepted ADRs and the code — never as a source of rules for this spec.
- The ADR index, then only the ADRs whose tags or decision match an element of the sketch or the diff (with their Rejected, State and Check sections).
- `PROJECT-SPEC.md` — only the sections `spec.md` cites in Technical notes → `Product documentation:`, and the rules from it in `docs/sdd/README.md` → Area rules.
- The design — only the boards `spec.md` cites in Technical notes → `Design:`, read as `.design/board-<n>.html` (`docs/sdd/README.md` → Design). Never `docs/design.html` itself.
- The project manifest `package.json` — which libraries and versions are installed.
- The source tree — targeted searches for the sketch's elements (names, purpose keywords, the library API they would wrap). Never read whole folders. Exclude `node_modules/` and `.next/` from every search.
- **Library facts** — only for APIs named in the sketch (in mode code: used in the changed code) whose use needs checking, in this order:
  1. **The installed package first** — read the installed package's own type declarations / documentation: for Next.js the docs shipped in `node_modules/next/dist/docs/` (they describe the installed version, which differs from older releases), for other packages the declaration files under `node_modules/<package>/`. Cite `<package>@<version>` and the `path:line`. It settles: does the API exist, which options, which signature, what its docs say.
  2. **Official online docs for the installed version** — only when the installed package does not settle it. A page counts only when it is verifiably for the installed major version (a version selector or a versioned URL, or the page states the version). An unversioned page counts only when the installed major is the latest published one. Docs for another version never count. Cite the URL and the version.
  3. Neither settles it → the finding is a `Q#` marked "unverified". **Never answer from memory or a guess.** Skip any API whose use an accepted ADR already settles.

## 1. Sketch (mode plan)

For each task, write in `audit.md` → Sketch — no runnable code, one block per task (never several tasks in one block):

- **Files:** to create or change.
- **Steps:** every navigation, data read or write, state change and side effect the task performs, each with the **exact API** that does it — a repo symbol or a library API with its name. "Store utilities", "router API", "redirect" without a name is not a step.
- **Context:** code outside the main component/UI layer (middleware, loaders, utils, services) that needs a shared dependency (router, store, i18n, theme, config) → how it gets it (passed in, imported instance, context) — named.
- **Cross-cutting artifacts:** translation namespaces and keys touched, route/config files added or moved, generated artifacts to regenerate.

A step whose API cannot be named is itself a finding (Library-native, or `Q#` "unverified").

## 2. Checks

**Evidence rule:** every finding cites concrete evidence — an ADR id and section, a repo `path:line`, a library API with the docs URL and version, or (Simplicity only) the compared elements. **No evidence, no finding.**

**Relevance:** a finding must change what a task builds or what the developer must decide.

**Decided before:** before recording a finding, check `audit.md` → Findings. A resolved finding with the same check, item and evidence is not raised again — cite it ("decided in A#").

1. **ADR.** Map each sketch step (or changed file) to ADRs through the index tags. Findings: a contradiction with an accepted ADR (including its Rejected list); copying a deviation listed in an ADR's State section; a pattern no accepted ADR covers (a new way to link, fetch, style, structure or name; a new dependency, area or top-level source folder; code outside the usual layer that navigates or reads global state). Apply each relevant ADR's Check hint.
2. **Reuse.** For every _new_ component, hook, util, type, style, translation namespace or route/config file, search the source tree by name, by purpose keywords and by the library API it would wrap. Also check that the spec's **Reference implementation** complies with the accepted ADRs.
3. **Library-native.** For each library touched that is installed: does the installed version already do this? The areas of this stack — verify each API in the installed docs before citing it (Library facts above):
   - **Next.js App Router** (`node_modules/next/dist/docs/01-app/`): linking and navigation (the link component, the navigation hooks and functions, redirects — never a bare platform API for in-app navigation); file conventions for loading, error and not-found states (no hand-built equivalents); data fetching in Server Components, caching and revalidation (Cache Components are enabled in `next.config.ts`) — server data is not copied into client state; mutations and forms through Server Functions; route handlers; metadata; image, font and script optimisation.
   - **React**: built-in hooks and form/transition primitives before a new helper or a new state library.
   - **Tailwind CSS**: utilities and the theme variables in `src/app/globals.css` before custom CSS or a new styling approach.
   - **React Hook Form + Zod**: form state, validation and error messages from the form library and the shared schema in `src/domain/schemas.ts` — no hand-written validation, no second schema for the route handler.
   - **TanStack Query**: request state, caching and retries from the query or mutation — no hand-written fetch-in-effect, no copy of the response in component state.
   - **`@turf/turf`, `suncalc`**: great circle, distance, bearing, points along a line and sun times from the library before hand-written formulas.
   - **Recharts, react-leaflet**: threshold lines, synchronised tooltips, polylines, markers and layers from the library before hand-drawn SVG or direct DOM work.
   - **Vitest + React Testing Library, Playwright** (Tests step): their matchers, queries, locators and mocking before a hand-written test helper.
4. **Simplicity.** Could fewer files, less state, fewer abstractions or no new wrapper do the same job? Evidence = the compared elements **plus** the concrete smaller alternative, which must not break an accepted ADR or a binding rule. Always a `Q#`, never a prerequisite.
5. **Product documentation.** Compare the sketch (or the changed code) with the cited sections of `PROJECT-SPEC.md` and the area rules taken from it. Findings, with the section or id as evidence: a name, type, threshold, error code, label or text that differs from the document; an import of React or Next.js in `src/domain`; a UI text outside `src/shared/texts.ts`; external data read outside `src/infrastructure/`; an `R#` without an `FR-`/`NFR-` id, or an id of the feature that no `R#` delivers. A difference the spec makes on purpose is a `Q#` — the developer decides which side changes. For a spec that builds UI, also against the cited boards (evidence: `.design/board-<n>.html:line`): no board cited, or a view without a `[manual]` AC against its board; a text, colour, font or icon that differs from the board; a colour, font or radius written as a literal in a component instead of a theme variable; a control built by hand where the board shows a basic control (ADR-0017); a layout, theme or state built that no board shows and no `Q#` settled.

## 3. Routing (mode plan)

Each finding gets the next `A#` in `audit.md` → Findings, with check, item, evidence and outcome.

| Finding | Outcome | Where it goes |
| --- | --- | --- |
| Contradicts an accepted ADR, or copies a State-listed deviation | `→ P<n>` | `P#` "follow ADR-NNNN: …" |
| A pattern no accepted ADR covers | `→ P<n>` | `proposed` ADR + `P#` |
| Something needed is missing from the repo (route, endpoint, schema entry, asset) | `→ P<n>` | `P#` "missing: …" |
| The spec **prescribes building** what the repo or an installed library provides | `→ P<n>` | `P#` "use X instead of building Y" |
| The reuse was simply missed | `→ Technical notes` | edit of the Reuse / Reference implementation / ADRs line |
| Differs from `PROJECT-SPEC.md` or breaks an area rule taken from it | `→ P<n>` | `P#` "follow `PROJECT-SPEC.md` §n: …" (a deliberate difference: `→ Q<n>`) |
| Differs from a cited design board | `→ P<n>` | `P#` "follow board <n>: …" (not on any board, or the board and `PROJECT-SPEC.md` disagree: `→ Q<n>`) |
| Simpler alternative; ambiguity; a step whose API cannot be named; unverified library fact | `→ Q<n>` | `Q#` |
| The developer dismisses a finding | `dismissed — <reason> — <developer>` | the `P#`/`Q#` is closed with that answer |

- Several `A#` may share one `P#`/`Q#`.
- **Resolved:** `→ P<n>`/`→ Q<n>` whose item is resolved; `→ Technical notes (shown YYYY-MM-DD)` — written in the same run whose reply lists the edit; `dismissed — …`.
- At `approve <id>` the audit **never edits and approves in the same turn**: any new finding — including a Technical-notes edit — means the approval is refused and the findings are shown.

## Mode: code

Runs once all implementation tasks are `done`, while the spec is `In progress`. Scope: the changed-file set against `<TARGET>` and its diff (`node scripts/sdd.mjs changed <TARGET>`, `node scripts/sdd.mjs diff <TARGET> <paths>`). No sketch — the code is the subject.

Checks — the five from section 2, applied to the code, evidence `path:line`; plus **ADR upkeep**: index ↔ files, and ADRs whose State or Changelog must change because this branch changed what the code does. Run the Check command of every ADR whose tags touch the changed areas.

Out of scope: lint, types, format and test results (Task check, End check), whether ACs are met (acceptance).

**Every finding carries a change proposal:** code — the files and the concrete change (`path`: replace X with Y), sized as one fix task; ADR — the exact edit or a new `proposed` ADR. A proposal that changes behaviour or scope opens change control instead.

Flow:

1. Findings → `TN` `blocked` (Notes: "awaiting code audit A#…"), the spec `Blocked`. Show each finding with its proposal and ask: accept, change, or dismiss. While an `A#` is open, a bare "ok" answers nothing.
2. Accepted code proposal → fix task `T<next>` (`todo`) whose text is the proposal; outcome `→ T<n>`. Fix tasks run through the per-task loop; the audit is not repeated for them.
3. Accepted ADR proposal → applied with the developer's consent and a Changelog line in that ADR; outcome `→ ADR-NNNN`.
4. Dismissed → `dismissed — <reason> — <developer>`.
5. All answered → `TN` back to `todo`, spec `In progress`.

Either way, write in `tasks.md` → `Notes / Decisions`: `Code audit: <ADRs checked> — <A# with outcomes, or "clean">`.

## Writing `audit.md`

- First run: create it with `node scripts/sdd.mjs add <id> audit` (never copy the template by hand or write it from memory); then edit it in place — never rewrite it whole.
- Every run appends a Runs row (date, mode, trigger) and its Findings rows, replaces the Sketch (mode plan), and sets `last_run` with `node scripts/sdd.mjs set-field <id> audit last_run today`.
- Never delete rows; a resolved finding changes only its Outcome.

## The reply

Short: counts per check, then each new `P#` / `Q#` / Technical-notes edit / code proposal with its `A#` and one line of evidence. End with a clear question to the developer: accept, change or dismiss each finding.

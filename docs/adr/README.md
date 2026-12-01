# Architecture Decision Records

One decision per file, one line per decision in the index below. Read the index **before** writing a spec or code, open the ADRs whose tags touch your area, and follow the accepted ones. Specs are history; ADRs are what the code must look like.

## How to use

- **The index is the entry point.** Agents read this file by default and open an ADR file when its tags or decision touch the task.
- **`accepted` is binding.** Nothing overrides it except another accepted ADR that supersedes it.
- **Rejected means closed.** An option listed under an ADR's **Rejected** is not proposed again — in review, in a spec, or by AI tooling. "But we are already on X" is not new information.
- **State says where the code lags.** When an ADR has a **State** section, the code does not match the decision yet; the section says what to do meanwhile. Never copy a pattern that State lists as a deviation.
- **Cite ids.** A spec lists the ADRs it applies in `Technical notes` → `ADRs:` (e.g. `ADR-0006, ADR-0025`).
- **Not covered = ask.** A need no accepted ADR covers — a new way to link, fetch, style, structure or name, a new dependency, a new area — is not improvised: draft a `proposed` ADR and ask a developer (Process below).
- **The repository README is not a rule source.** Where it disagrees with an ADR or the agent guidelines (`AGENTS.md`, `docs/sdd/`), those win.
- **List them with the tool:** `node scripts/sdd.mjs adrs` prints every ADR with its status in the file and in the index.

## ADR file

`NNNN-<kebab-title>.md`, from [`_template.md`](./_template.md). Front matter: `id` (`ADR-NNNN`), `title`, `status`, `tags`, `date` (decision date, `YYYY-MM-DD`), `source` (where it was decided), `superseded_by`. Sections, in order:

| Section      | Content                                                                      |
| ------------ | ---------------------------------------------------------------------------- |
| Decision     | 1–3 imperative sentences — the rule as it is checked. Copied into the index. |
| Why          | The reason, short; a longer analysis is linked, not restated.                |
| Rejected     | Options considered and not taken — do not re-propose.                        |
| Consequences | What the decision rules in and out.                                          |
| State        | Only while the code does not match yet: where, and what to do meanwhile.     |
| Details      | Specifics and scope limits; links to the handoffs that implement it.         |
| Check        | Optional: how to detect a violation — search pattern, lint rule, test.       |
| Changelog    | `YYYY-MM-DD — <change> — consent: <name>` for every change after acceptance. |

Empty sections are omitted, except Decision.

**Check commands run unchanged in every shell the team uses:** one read-only search command (e.g. `git grep --untracked -nE '<pattern>' <paths>`), single quotes only, no pipes; exclude paths with a pathspec or a lookahead instead of piping.

## Statuses

| Status               | Meaning                                                                         |
| -------------------- | ------------------------------------------------------------------------------- |
| `proposed`           | Drafted (by an agent or a developer), waiting for a developer. Not binding.     |
| `accepted`           | Approved by a developer. Binding.                                               |
| `superseded by NNNN` | Replaced by ADR-NNNN; kept for history. Front matter `superseded_by: ADR-NNNN`. |

## Tags

Fixed vocabulary — use only these. A new tag is added as part of approving the ADR that needs it.

| Tag           | Covers                                                       |
| ------------- | ------------------------------------------------------------ |
| `stack`       | Choice of a library, framework, runtime or version           |
| `routing`     | Router, routes, navigation, URL state                        |
| `ui`          | Component library, reusable components, previews             |
| `styling`     | Theme, styling order, tokens                                 |
| `data`        | Server state, API contracts, caching                         |
| `forms`       | Forms and schema validation                                  |
| `i18n`        | Translations, locales, formatting                            |
| `testing`     | What is tested, by whom, with what                           |
| `tooling`     | Build, lint, format, hooks, monitoring, runtime              |
| `conventions` | Naming, typing and coding rules                              |
| `structure`   | Repository and folder layout, placement of code              |

## Process

1. **Propose.** Whoever finds a need no accepted ADR covers — a developer, or an agent in `spec-new` / `spec-implement` — copies `_template.md` to the next free number, fills it with `status: proposed`, and adds its row to the index. An agent may create `proposed` ADRs; it then stops and asks a developer. A spec that needs it carries `P#. ADR-NNNN proposed — accept? — open` and cannot be approved while it is open.
2. **Accept.** A developer reviews it and sets `status: accepted` (file and index row), with a Changelog line `YYYY-MM-DD — accepted — consent: <name>`. Rejecting it: the file and its index row are deleted before merge, and the rejected option is recorded under **Rejected** in the accepted ADR that covers the area (with a Changelog line), so it is not proposed again.
3. **Change.** An accepted ADR changes only with a developer's consent, recorded as a Changelog line. A change that reverses the decision is a new ADR that supersedes the old one: the old file gets `status: superseded by NNNN` and `superseded_by:`; ids are never reused or renumbered.
4. **Keep State honest.** When code catches up with a decision, or a new deviation is found, the State section is updated (with consent, like any change).
5. **Number collisions.** Two branches that drafted the same number: the one merged second renumbers its ADR (file name, `id`, index row, and the `P#` that cites it) before merging.

## Index

| ID | Decision | Tags | Status |
| --- | --- | --- | --- |
| [ADR-0001](./0001-nextjs-application-framework.md) | Build the application with Next.js and React. | `stack` | `accepted` |
| [ADR-0002](./0002-npm-package-manager.md) | Use npm as the only package manager; `package-lock.json` is the only lockfile. | `tooling` | `accepted` |
| [ADR-0003](./0003-vitest-unit-tests.md) | Write unit tests with Vitest and React Testing Library, run in the jsdom environment. | `testing`, `stack` | `accepted` |
| [ADR-0004](./0004-prettier-formatting.md) | Format code with Prettier in its default configuration; a file that fails `prettier --check` does not pass the Task check or the full gate. | `tooling` | `accepted` |
| [ADR-0005](./0005-app-router-in-app-directory.md) | Use the Next.js App Router; routes and route handlers live in `src/app/`. | `routing`, `structure` | `accepted` |
| [ADR-0006](./0006-typescript-strict.md) | Write application code in TypeScript with `strict` enabled; import across folders through the `@/*` path alias, which points at `src/`. | `conventions`, `stack` | `accepted` |
| [ADR-0007](./0007-tailwind-css-styling.md) | Style components with Tailwind CSS utility classes; theme values are CSS variables defined in `src/app/globals.css`. | `styling`, `stack` | `accepted` |
| [ADR-0008](./0008-layered-source-structure.md) | Application code lives in `src/` in five layers — `app`, `domain`, `infrastructure`, `features`, `shared`. `src/domain` is pure TypeScript: it imports nothing from React or Next.js, and the rule engine in it does no I/O. | `structure`, `conventions` | `accepted` |
| [ADR-0009](./0009-react-hook-form-and-zod.md) | Build forms with React Hook Form and validate with Zod. The schemas live in `src/domain/schemas.ts`, and the same schema validates the form and the body of the route handler. | `forms`, `data` | `accepted` |
| [ADR-0010](./0010-tanstack-query-client-server-state.md) | Call the API from the browser and cache its results on the client with TanStack Query. | `data`, `stack` | `accepted` |
| [ADR-0011](./0011-weather-provider-interface.md) | All weather data is read on the server through the `WeatherProvider` interface in `src/infrastructure/weather/`; `MockWeatherProvider` serves the scenarios from `fixtures/scenarios/` for the demo mode and the tests. | `data`, `structure` | `accepted` |
| [ADR-0012](./0012-leaflet-map.md) | Render the map with Leaflet through react-leaflet and OpenStreetMap tiles, loaded on the client only with `dynamic(..., { ssr: false })`. | `ui`, `stack` | `accepted` |
| [ADR-0013](./0013-recharts-charts.md) | Draw charts with Recharts. | `ui`, `stack` | `accepted` |
| [ADR-0014](./0014-turf-and-suncalc.md) | Compute route geometry — the great circle, distance, bearing and points along the line — with `@turf/turf`, and sunrise and sunset with `suncalc`. | `stack` | `accepted` |
| [ADR-0015](./0015-polish-ui-texts-module.md) | The UI is in Polish only, without an i18n mechanism. Every UI text and rule message lives in `src/shared/texts.ts` — none is written in a component. Identifiers, types, functions and file names are English. | `i18n`, `conventions` | `accepted` |
| [ADR-0016](./0016-playwright-e2e.md) | Cover the main path with a Playwright end-to-end test, run against the production build with the mock weather provider. | `testing`, `stack` | `accepted` |
| [ADR-0017](./0017-shadcn-ui-component-library.md) | Build the UI from shadcn/ui components, added to the repository as source files under `src/shared/ui/` and styled with Tailwind CSS. | `ui`, `stack` | `accepted` |

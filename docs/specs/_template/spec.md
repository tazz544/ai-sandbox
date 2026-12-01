---
id: YYYY-MM-DD-HHMMSS-feature-name
title: <Feature name>
status: Draft
owner: <name>
ticket: <KEY-123 or empty>
created: YYYY-MM-DD
approved:
---

> **Files:** [tasks.md](./tasks.md) · [to-tests-handoff.md](./to-tests-handoff.md) _(only on the developer's request — `handoff <id> <template>`)_ · **Statuses:** [Status tables](../../sdd/03-status-model.md) · **Process:** [SDD process](../../sdd/README.md)

# <Feature name>

## Summary

One or two sentences: what is being built and for whom.

## Motivation

The user/business problem. Link the ticket / estimation handoff instead of copying its content.

## Requirements

Observable behaviour only, no implementation. Every requirement is testable and ends with the `FR-` / `NFR-` ids of [PROJECT-SPEC.md](../../../PROJECT-SPEC.md) it delivers, in parentheses; one that no id covers is new scope and needs a `Q#`.

- R1. ... (FR-00)
- R2. ... (FR-00, NFR-00)

## Out of scope

- What deliberately is NOT in scope, including what a reviewer might assume by default.

## Technical notes

Constraints and touch points, not a design. Refer to decisions in ADRs and to the area rules — do not make them again here.

- ADRs: the accepted ADRs applied, from the [index](../../adr/README.md) — ids only, e.g. `ADR-0006, ADR-0025`. A need no ADR covers → `proposed` ADR + `P#`.
- Product documentation: the sections of `PROJECT-SPEC.md` this spec delivers and relies on (requirements, weather rules, contracts, texts) — section numbers and ids, not their content.
- Design: the boards of `docs/design.html` this spec builds (number and title) and what it needs that they do not show. No UI = "—".
- Affected areas: concrete paths.
- Reference implementation: the existing counterpart in the repo whose pattern is copied.
- Reuse: components/hooks/utils to extend (by name).
- APIs: for every navigation, data read/write and state change — the concrete API that does it (a repo symbol or a library API), also in code outside the UI layer (middleware, loaders, services).
- Routes & URL state: the route segments under `src/app/` touched (pages, layouts, route handlers), their URLs, dynamic params and search params — what exists / what is new. None = "—".
- Data & contracts: the types in `src/domain/types.ts` and the Zod schemas in `src/domain/schemas.ts` added or changed; where data is read and written (route handlers, `WeatherProvider`, external APIs, localStorage) and how it is cached. None = "—".
- Texts: the UI texts and rule messages added to `src/shared/texts.ts`. None = "—".
- Styling: theme variables and global styles in `src/app/globals.css` added or changed. None = "—".
- Deviations from guidelines: deliberate deviations from the component defaults with a short reason. None = "—".

## Prerequisites

Conditions that must hold before implementation: missing dependencies, code that diverges from an accepted ADR without a State entry, an ADR awaiting the developer's acceptance (`P#. ADR-NNNN proposed — accept? — open`), decisions needed. None = write "—".
Every item ends with a state: `open` · `resolved: <decision> (YYYY-MM-DD)` · `→ T<n>` (turned into a task with the user's consent).

- P1. ... — open

## Acceptance criteria

Every AC points to its requirement(s) and the way it is verified: `[auto]` — a unit test written after the solution is accepted, `[manual]` — a scenario checked by a person at acceptance. Every AC describes an observable outcome (the address the user lands on, the text shown, the request sent), not an internal function call; it names no test files or titles. Results are recorded in `tasks.md` → Verification, not here.

- AC1 (R1) [auto] — Given …, when …, then ….
- AC2 (R2) [manual] — Scenario: ….

## Open questions

All must be resolved before `Approved`. Do not delete — mark: `Q1. ~~question~~ → answer (YYYY-MM-DD)`.

- Q1. ...

## Changelog

Empty until `Approved`. Afterwards every change to the body of this file: `YYYY-MM-DD — <what changed> — <why> — consent: <user>`.

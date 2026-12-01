---
id: ADR-0015
title: Polish-only UI with all texts in one module
status: accepted
tags: [i18n, conventions]
date: 2026-12-01
source: PROJECT-SPEC.md NFR-08, §2, §10
superseded_by:
---

# ADR-0015 — Polish-only UI with all texts in one module

## Decision

The UI is in Polish only, without an i18n mechanism. Every UI text and rule message lives in `src/shared/texts.ts` — none is written in a component. Identifiers, types, functions and file names are English.

## Why

- NFR-08 of `PROJECT-SPEC.md`: one language, texts in one place instead of scattered over components.

## Rejected

- An i18n library or locale files.

## Consequences

- A component reads its texts from `src/shared/texts.ts`; a task that adds UI adds its texts there in the same slice.
- `GO`, `MARGINAL`, `NO_GO` and `UNKNOWN` are values in code only; the UI shows the Polish labels of `PROJECT-SPEC.md` §10 ("Można lecieć", "Warunki graniczne", "Nie lecieć", "Brak danych").
- The terms of the glossary (`PROJECT-SPEC.md` §2) are used literally in code, types and UI.

## Changelog

- 2026-12-01 — proposed — drafted by the agent from `PROJECT-SPEC.md` NFR-08, §2 and §10, on the developer's request to align the ADRs with it.
- 2026-12-01 — accepted — consent: Krzysztof Drozdowski.

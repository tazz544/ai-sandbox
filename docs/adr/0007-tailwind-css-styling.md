---
id: ADR-0007
title: Tailwind CSS for styling
status: accepted
tags: [styling, stack]
date: 2026-12-01
source: create-next-app defaults used at project setup; developer decision on the component library (2026-12-01)
superseded_by:
---

# ADR-0007 — Tailwind CSS for styling

## Decision

Style components with Tailwind CSS utility classes; theme values are CSS variables defined in `src/app/globals.css`.

## Why

- The project was scaffolded with Tailwind CSS (`create-next-app` defaults).
- The developer chose shadcn/ui as the component library (the open question of `PROJECT-SPEC.md` §12, answered 2026-12-01); it is built on Tailwind CSS.

## Rejected

- MUI, a component library with its own styling and theme system — offered as the alternative to shadcn/ui and not chosen.

## Consequences

- A new colour, font or other theme value is added as a variable in `src/app/globals.css` and used through its utility class — not as a literal in a component.
- Another styling approach is a new ADR.

## Details

- Versions: `tailwindcss` and `@tailwindcss/turbopack` 4.3.3; the loader is registered in `next.config.ts`.
- The component library itself: ADR-0017.

## Changelog

- 2026-12-01 — proposed — drafted by the agent during the SDD setup, from the scaffold defaults.
- 2026-12-01 — still proposed after aligning the ADRs with `PROJECT-SPEC.md`: linked to the open component-library question; `globals.css` moved to `src/app/`.
- 2026-12-01 — accepted, with the component-library question answered (shadcn/ui): Why and Rejected updated, the State section removed — consent: Krzysztof Drozdowski.

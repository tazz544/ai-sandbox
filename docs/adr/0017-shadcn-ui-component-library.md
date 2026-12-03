---
id: ADR-0017
title: shadcn/ui as the component library
status: accepted
tags: [ui, stack]
date: 2026-12-01
source: developer decision (2026-12-01) on the open question of PROJECT-SPEC.md §12
superseded_by:
---

# ADR-0017 — shadcn/ui as the component library

## Decision

Build the UI from shadcn/ui components, added to the repository as source files under `src/shared/ui/` and styled with Tailwind CSS.

## Why

- `PROJECT-SPEC.md` §6 asks for a component library that fits the design and names MUI and shadcn/ui as examples; the developer chose shadcn/ui.
- It uses the styling already in the project (ADR-0007).

## Rejected

- MUI — offered as the alternative and not chosen.

## Consequences

- A basic control (button, input, dialog, drawer, table, tooltip, …) is taken from shadcn/ui before one is written by hand.
- The components are source files of this repository: they are added with the shadcn CLI and may be adjusted; they follow the same rules as other code (texts in `src/shared/texts.ts`, ADR-0015).
- Another component library is a new ADR.

## State

- Not set up yet: shadcn/ui is not initialised and no component has been added. Configuration decided 2026-12-01 (spec F5 P2): CLI default style and neutral base; CSS variables on; dark palette from boards in `globals.css`; aliases `ui`→`@/shared/ui`, `components`→`@/shared/components`, `utils`→`@/shared/utils`, `lib`→`@/shared`, `hooks`→`@/shared/hooks`; default icon library plus local SVGs for board-only glyphs.

## Changelog

- 2026-12-01 — proposed — drafted by the agent from the developer's choice of shadcn/ui; the placement under `src/shared/ui/` is the agent's proposal.
- 2026-12-01 — accepted, including the placement under `src/shared/ui/`; State updated accordingly — consent: Krzysztof Drozdowski.
- 2026-12-01 — State: shadcn CLI configuration for F5 (style, palette, aliases) — consent: Krzysztof Drozdowski (demo SDD).

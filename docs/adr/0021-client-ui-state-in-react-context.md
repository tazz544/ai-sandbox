---
id: ADR-0021
title: Client UI state in React state and context
status: accepted
tags: [ui, conventions]
date: 2026-12-01
source: spec 2026-12-01-124712-planner-ui (NFR-07 and FR-01 of PROJECT-SPEC.md)
superseded_by:
---

# ADR-0021 — Client UI state in React state and context

## Decision

Hold client-side UI state — state that is not server data, not form state, not in the URL and not in browser storage — in React state: `useState` / `useReducer` in the nearest common parent, passed down as props. When components of several features read it, put it in a React context with its provider and a `use<Name>()` hook in `src/shared/`. No state-management library.

## Why

- NFR-07 of `PROJECT-SPEC.md` lets the user switch every time in the UI between local time and UTC: the switch sits in the header, and the planner, the result view and the segment details all read it. No accepted ADR says where such state lives — ADR-0010 covers server state, ADR-0009 form state.
- React provides it: `createContext`, `useContext` / `use`, `useState`, `useReducer` (`react@19.3.0`, `node_modules/@types/react/index.d.ts:716`, `:1689`, `:1980`, `:1696`, `:1715`). A library would be a new dependency for a handful of values.
- State that only one feature uses (the submitted request of the planner, the point being picked on the map) needs no context: it stays in that feature's shell component.

## Rejected

- A state-management library (Zustand, Redux, Jotai, …) — a new dependency.
- Module-level variables or values on `window` — React does not re-render on their change, and on the server a module variable is shared between requests.
- A copy of a server response in a context — the response is read from the query cache (ADR-0010).

## Consequences

- A cross-feature context lives in one file under `src/shared/` that exports the provider and the hook (first: `src/shared/timeFormat.tsx` with `TimeFormatProvider` and `useTimeFormat()`); the provider is mounted once, in the providers component that `src/app/layout.tsx` renders, next to the `QueryClientProvider`.
- A context holds UI state only — a value and its setter; it does not fetch and does not keep server data.
- Only Client Components read a context; a Server Component gets nothing from it.
- State the user must be able to share or reload goes to the URL, and state that must survive a visit goes to browser storage — each by its own decision, not by this one.

## Details

- First use: the time format ("Czas lokalny" / "UTC (Z)") of spec `2026-12-01-124712-planner-ui`. It is not remembered between visits — `PROJECT-SPEC.md` does not ask for that.

## Check

- `git grep --untracked -nE 'from .(zustand|redux|react-redux|@reduxjs/toolkit|jotai|recoil|mobx|valtio)(/[^ ]*)?.;?$' -- src` prints nothing.

## Changelog

- 2026-12-01 — proposed — drafted by the agent for spec 2026-12-01-124712-planner-ui.
- 2026-12-01 — accepted — consent: Krzysztof Drozdowski (demo SDD)

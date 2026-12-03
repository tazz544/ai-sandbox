---
id: ADR-0023
title: Browser storage through validated store modules
status: accepted
tags: [data, conventions]
date: 2026-12-01
source: spec 2026-12-01-124720-profiles-and-sharing (FR-07 of PROJECT-SPEC.md)
superseded_by:
---

# ADR-0023 — Browser storage through validated store modules

## Decision

Read and write `localStorage` only through a store module (`<name>Store.ts`) in the feature that owns the data. The module keeps one versioned key (`heliroute:<name>:v<n>`), validates what it reads with a Zod schema from `src/domain/schemas.ts`, and gives the data to React through `useSyncExternalStore`.

## Why

- FR-07 of `PROJECT-SPEC.md` keeps the user's own minima profiles in localStorage; no accepted ADR says how browser storage is used.
- Stored data is outside the application's control — written by an older version, edited by hand, changed in another tab — so it is validated like any other input (ADR-0009).
- The page is prerendered, and there is no storage on the server. React's built-in for reading an external store is `useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)` (`react@19.3.0`, `node_modules/@types/react/index.d.ts:1931`): its third argument supplies the snapshot for the server render ("nothing stored"), the second the real one in the browser.

## Rejected

- `localStorage` calls in components.
- Reading in `useEffect` and copying into `useState` — a second copy of the data that other tabs and other components do not update.
- `use(browser())` around the views that show stored data — the installed Next.js guide keeps it for a component whose first browser render cannot match the server HTML (`node_modules/next/dist/docs/01-app/02-guides/single-page-applications.md:219-221`); a server snapshot avoids that.
- A state or persistence library — a new dependency.

## Consequences

- A value that is missing, unreadable or fails the schema is treated as "nothing stored" — never thrown.
- A write that fails (storage full or disabled) is returned to the caller as a failure, so the UI can say that nothing was saved.
- `getSnapshot` returns the same reference while the stored string is unchanged; the module notifies its subscribers after its own writes and on the `storage` event of `window` (a change made in another tab).
- A change of the stored shape is a new version in the key; the module that bumps it decides whether the old key is migrated or dropped.
- Nothing secret is stored — no API keys (NFR-10).

## Details

- First store: `src/features/profiles/customProfilesStore.ts`, key `heliroute:custom-profiles:v1` (spec `2026-12-01-124720-profiles-and-sharing`).
- `sessionStorage` follows the same rule if it is ever needed.

## Check

- `git grep --untracked -nE '(local|session)Storage' -- src ':!src/**/*Store.ts' ':!src/**/*.test.ts' ':!src/**/*.test.tsx'` prints nothing.

## Changelog

- 2026-12-01 — proposed — drafted by the agent for spec 2026-12-01-124720-profiles-and-sharing.
- 2026-12-01 — accepted — consent: Krzysztof Drozdowski (demo SDD)

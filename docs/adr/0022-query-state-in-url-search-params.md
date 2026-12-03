---
id: ADR-0022
title: Query state in the URL search params
status: accepted
tags: [routing]
date: 2026-12-01
source: spec 2026-12-01-124720-profiles-and-sharing (FR-08 of PROJECT-SPEC.md)
superseded_by:
---

# ADR-0022 — Query state in the URL search params

## Decision

Keep shareable view state in the search params of the page URL. Read them in a Client Component with `useSearchParams` behind a `<Suspense>` boundary and write them with `window.history.replaceState` — never with a navigation. One `urlState.ts` module per feature owns the parameter names and converts between the search params and the typed state, validated with the Zod schema from `src/domain/schemas.ts`.

## Why

- FR-08 of `PROJECT-SPEC.md` puts the query (A, B, time, speed, profile) in the URL and has an opened link fill the form and start the assessment; no accepted ADR says how URL state is read and written.
- The installed Next.js integrates the native History API into the router: components that read `useSearchParams` update after `pushState` / `replaceState` (`node_modules/next/dist/docs/01-app/01-getting-started/04-linking-and-navigating.md:344-403`), so writing the URL needs no navigation and no request to the server.
- `useSearchParams` is read-only and, with Cache Components enabled, needs a `<Suspense>` boundary; the rest of the page stays prerendered (`node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-search-params.md:8,82-88`).
- A value read from a URL is user input: it goes through the same Zod schema as the form (ADR-0009).

## Rejected

- The page's `searchParams` prop passed to the Client Component and unwrapped with `use()` — it is a request-time API that opts the page into dynamic rendering (`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md:117-120`), while the planner needs the params only in the browser.
- `router.push()` / `router.replace()` to update the params — each is a client-side navigation (`node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-router.md:44-45`); the page does not change, only its state.
- A URL-state library — a new dependency for one page.
- Reading `window.location` during render — the first browser render would not match the prerendered HTML. Inside an event handler it is the documented way (`04-linking-and-navigating.md:348`).

## Consequences

- The component tree inside the `useSearchParams` boundary is rendered in the browser: the prerendered HTML holds the boundary's fallback, not the form (`use-search-params.md:86`). The fallback is a skeleton of the panel.
- A component writes the URL only through its feature's `urlState.ts`; parameter names are lower-case words written in one place.
- A missing or invalid parameter never breaks the page: the module returns what is valid and the form shows the rest as empty or invalid.
- Every write keeps the parameters it does not own — in particular `scenario` (the demo mode, ADR-0011).
- `window.history.pushState` is used instead of `replaceState` only where the Back button must return to the previous state; a spec names such a place.
- An event handler that only needs the current address (copying a link) reads `window.location` there, without the hook.

## Details

- The parameter names and the encoding of each value are set by the spec that adds them (first: `2026-12-01-124720-profiles-and-sharing`).
- Server code does not read these params; a Route Handler gets its input in the request body or its own query string (`PROJECT-SPEC.md` §7).

## Check

- `git grep --untracked -nE 'useSearchParams|history\.(push|replace)State' -- src` lists only `urlState.ts` modules and the components that call them.

## Changelog

- 2026-12-01 — proposed — drafted by the agent for spec 2026-12-01-124720-profiles-and-sharing.
- 2026-12-01 — accepted — consent: Krzysztof Drozdowski (demo SDD)

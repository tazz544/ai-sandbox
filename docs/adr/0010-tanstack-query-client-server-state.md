---
id: ADR-0010
title: TanStack Query for server state on the client
status: accepted
tags: [data, stack]
date: 2026-12-01
source: PROJECT-SPEC.md §6 (Stack)
superseded_by:
---

# ADR-0010 — TanStack Query for server state on the client

## Decision

Call the API from the browser and cache its results on the client with TanStack Query.

## Why

- `PROJECT-SPEC.md` §6 names it for calling the route assessment and caching its result.

## Consequences

- Request state (loading, error, retry) comes from the query or mutation — not from hand-written `useEffect` + `fetch` + `useState`.
- A response is read from the query cache, not copied into component state.
- Changing the minima profile does not refetch: the verdict is recalculated locally from the cached `RouteAssessment` with the domain rule engine (FR-07, NFR-02).

## Details

- Package: `@tanstack/react-query`.

## Changelog

- 2026-12-01 — proposed — drafted by the agent from `PROJECT-SPEC.md` §6, on the developer's request to align the ADRs with it.
- 2026-12-01 — accepted — consent: Krzysztof Drozdowski.

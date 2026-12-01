---
id: ADR-0014
title: Turf for route geometry and suncalc for daylight
status: accepted
tags: [stack]
date: 2026-12-01
source: PROJECT-SPEC.md §6 (Stack), §8
superseded_by:
---

# ADR-0014 — Turf for route geometry and suncalc for daylight

## Decision

Compute route geometry — the great circle, distance, bearing and points along the line — with `@turf/turf`, and sunrise and sunset with `suncalc`.

## Why

- `PROJECT-SPEC.md` §6 names both libraries; `suncalc` works locally, without network requests (§8).

## Consequences

- A geometry or sun-position calculation is hand-written only when the library does not provide it — the audit's Library-native check applies.
- Both are used from `src/domain/` (they are not React or Next.js, ADR-0008).

## Details

- Packages: `@turf/turf`, `suncalc` (ships its own type declarations).

## Changelog

- 2026-12-01 — proposed — drafted by the agent from `PROJECT-SPEC.md` §6 and §8, on the developer's request to align the ADRs with it.
- 2026-12-01 — accepted — consent: Krzysztof Drozdowski.

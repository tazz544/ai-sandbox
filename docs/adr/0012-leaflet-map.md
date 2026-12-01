---
id: ADR-0012
title: Leaflet with react-leaflet and OSM tiles for the map
status: accepted
tags: [ui, stack]
date: 2026-12-01
source: PROJECT-SPEC.md §6 (Stack), §12 (Podjęte decyzje)
superseded_by:
---

# ADR-0012 — Leaflet with react-leaflet and OSM tiles for the map

## Decision

Render the map with Leaflet through react-leaflet and OpenStreetMap tiles, loaded on the client only with `dynamic(..., { ssr: false })`.

## Why

- No API key, simple colouring of route segments, less configuration than MapLibre GL (`PROJECT-SPEC.md` §12).

## Rejected

- MapLibre GL — more configuration.

## Consequences

- The map component is never rendered on the server.
- The OSM attribution is shown in the map footer (`PROJECT-SPEC.md` §8).
- The map always has a non-map alternative, the points table (NFR-05).

## Details

- Packages: `leaflet`, `react-leaflet`, `@types/leaflet`.

## Changelog

- 2026-12-01 — proposed — drafted by the agent from `PROJECT-SPEC.md` §6 and §12, on the developer's request to align the ADRs with it.
- 2026-12-01 — accepted — consent: Krzysztof Drozdowski.

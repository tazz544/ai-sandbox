---
id: ADR-0013
title: Recharts for charts
status: accepted
tags: [ui, stack]
date: 2026-12-01
source: PROJECT-SPEC.md §6 (Stack), §12 (Podjęte decyzje)
superseded_by:
---

# ADR-0013 — Recharts for charts

## Decision

Draw charts with Recharts.

## Why

- Ready-made threshold lines and synchronised tooltips for the route profile; visx needs more code (`PROJECT-SPEC.md` §12).

## Rejected

- visx — more code for the same result.

## Consequences

- Threshold lines and the synchronised tooltip of the route profile use what Recharts provides, not hand-drawn SVG.

## Details

- Package: `recharts`.

## Changelog

- 2026-12-01 — proposed — drafted by the agent from `PROJECT-SPEC.md` §6 and §12, on the developer's request to align the ADRs with it.
- 2026-12-01 — accepted — consent: Krzysztof Drozdowski.

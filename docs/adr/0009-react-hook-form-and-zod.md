---
id: ADR-0009
title: React Hook Form with Zod schemas shared with the API
status: accepted
tags: [forms, data]
date: 2026-12-01
source: PROJECT-SPEC.md §6 (Stack), §7, NFR-10
superseded_by:
---

# ADR-0009 — React Hook Form with Zod schemas shared with the API

## Decision

Build forms with React Hook Form and validate with Zod. The schemas live in `src/domain/schemas.ts`, and the same schema validates the form and the body of the route handler.

## Why

- One schema for the client and the server keeps the form and the API contract from drifting apart (`PROJECT-SPEC.md` §7).
- Input is always validated on the server (NFR-10).

## Consequences

- No hand-written validation in components or route handlers: a new input rule goes into the schema.
- A route handler rejects a body that fails its schema with `VALIDATION_ERROR` (HTTP 400) in the error format of `PROJECT-SPEC.md` §7.
- Types that have a schema are derived from it or kept identical to `src/domain/types.ts`.

## Details

- Packages: `react-hook-form`, `zod`, `@hookform/resolvers` (connects the two).

## Changelog

- 2026-12-01 — proposed — drafted by the agent from `PROJECT-SPEC.md` §6 and §7, on the developer's request to align the ADRs with it.
- 2026-12-01 — accepted — consent: Krzysztof Drozdowski.

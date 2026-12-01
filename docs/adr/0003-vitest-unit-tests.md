---
id: ADR-0003
title: Vitest and React Testing Library for unit tests
status: accepted
tags: [testing, stack]
date: 2026-12-01
source: developer decision during the SDD setup
superseded_by:
---

# ADR-0003 — Vitest and React Testing Library for unit tests

## Decision

Write unit tests with Vitest and React Testing Library, run in the jsdom environment.

## Why

- The SDD process needs commands that run the tests related to given files and given test files with a verbose reporter; the developer chose Vitest with Testing Library for them.

## Rejected

- Jest with Testing Library — offered as the alternative and not chosen.

## Consequences

- Tests are run only through the project scripts: `npm run test`, `npm run test:related -- <files>`, `npm run test:files -- <test files>`.
- A test asserts what the user observes (text rendered, URL, request sent) through Testing Library queries, not internal calls.
- Vitest does not support `async` Server Components (`node_modules/next/dist/docs/01-app/02-guides/testing/vitest.md`). Behaviour that can only be checked end to end needs an E2E tool — that is a new ADR; until then such an AC is `[manual]`.

## Details

- Configuration: `vitest.config.mts` (`@vitejs/plugin-react`, `resolve.tsconfigPaths` for the `@/*` alias, `environment: "jsdom"`, `passWithNoTests`).
- Placement and naming of test files: `docs/sdd/README.md` → Component and code defaults.

## Changelog

- 2026-12-01 — recorded by the agent during the SDD setup, from the developer's choice of test tooling.
- 2026-12-01 — accepted — consent: Krzysztof Drozdowski.

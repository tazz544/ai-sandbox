---
id: ADR-0016
title: Playwright for the end-to-end test
status: accepted
tags: [testing, stack]
date: 2026-12-01
source: PROJECT-SPEC.md §6 (Stack), NFR-09
superseded_by:
---

# ADR-0016 — Playwright for the end-to-end test

## Decision

Cover the main path with a Playwright end-to-end test, run against the production build with the mock weather provider.

## Why

- NFR-09 of `PROJECT-SPEC.md` asks for one E2E test of the main path; unit tests cannot cover `async` Server Components (ADR-0003).

## Consequences

- E2E tests live in `e2e/` and are run only through `npm run test:e2e`; the full gate runs them after the build.
- They use `MockWeatherProvider` (ADR-0011), so they do not depend on the network or on the current weather.
- E2E is for the main path, not a replacement for unit and integration tests: a behaviour that a Vitest test can prove is an `[auto]` AC proven there.

## Details

- Configuration: `playwright.config.ts` — Chromium only, port 3100, the server started with `npm run start` and `WEATHER_PROVIDER=mock`.
- The browser is installed once per machine with `npx playwright install chromium`.

## Changelog

- 2026-12-01 — proposed — drafted by the agent from `PROJECT-SPEC.md` §6 and NFR-09, on the developer's request to align the ADRs with it.
- 2026-12-01 — accepted — consent: Krzysztof Drozdowski.

---
id: ADR-0001
title: Next.js as the application framework
status: accepted
tags: [stack]
date: 2026-12-01
source: developer request at project setup
superseded_by:
---

# ADR-0001 — Next.js as the application framework

## Decision

Build the application with Next.js and React.

## Why

- The developer chose Next.js when the project was created.

## Consequences

- Framework features (routing, rendering, data fetching, caching, image and font handling) come from Next.js; a second framework or a separate bundler is a new ADR.
- The installed version differs from older releases: read the docs shipped in `node_modules/next/dist/docs/` before writing code (`AGENTS.md`).

## Details

- Versions are pinned in `package.json`: `next` 16.4.6, `react` and `react-dom` 19.3.0. An upgrade to a new major version is a change to this ADR.
- Configuration: `next.config.ts`.

## Changelog

- 2026-12-01 — recorded by the agent during the SDD setup, from the developer's request to create the project in Next.js.
- 2026-12-01 — accepted — consent: Krzysztof Drozdowski.

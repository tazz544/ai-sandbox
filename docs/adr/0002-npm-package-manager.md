---
id: ADR-0002
title: npm as the package manager
status: accepted
tags: [tooling]
date: 2026-12-01
source: developer decision at project setup
superseded_by:
---

# ADR-0002 — npm as the package manager

## Decision

Use npm as the only package manager; `package-lock.json` is the only lockfile.

## Why

- The developer asked for npm after the project had been scaffolded with pnpm.

## Rejected

- pnpm — the project was scaffolded with it and switched to npm on the developer's request.

## Consequences

- Dependencies are added with `npm install`; scripts run through `npm run <script>`.
- No `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `yarn.lock` or `bun.lock` in the repository, and no `packageManager` field naming another tool.

## Check

- `git ls-files --cached --others pnpm-lock.yaml pnpm-workspace.yaml yarn.lock bun.lock bun.lockb` prints nothing.

## Changelog

- 2026-12-01 — recorded by the agent during the SDD setup, from the developer's request to switch from pnpm to npm.
- 2026-12-01 — accepted — consent: Krzysztof Drozdowski.

---
id: ADR-0006
title: TypeScript in strict mode
status: accepted
tags: [conventions, stack]
date: 2026-12-01
source: PROJECT-SPEC.md §6 (Stack), NFR-11
superseded_by:
---

# ADR-0006 — TypeScript in strict mode

## Decision

Write application code in TypeScript with `strict` enabled; import across folders through the `@/*` path alias, which points at `src/`.

## Why

- `PROJECT-SPEC.md` lists "TypeScript strict" in the stack (§6) and as a quality requirement (NFR-11).

## Consequences

- New application files are `.ts` / `.tsx`. Plain JavaScript is limited to tooling and configuration (`eslint.config.mjs`, `scripts/*.mjs`).
- `npm run typecheck` must pass before a spec enters `Verification` (End check) and in the full gate.
- Type errors are fixed, not silenced: no `// @ts-ignore`, no `any` to get past the checker.
- The domain types of `PROJECT-SPEC.md` §7 live in `src/domain/types.ts` and are used as written there.

## Details

- Configuration: `tsconfig.json` (`strict: true`, `paths: { "@/*": ["./src/*"] }`).

## Check

- `git grep --untracked -nE '@ts-ignore|@ts-nocheck' -- '*.ts' '*.tsx'` prints nothing.

## Changelog

- 2026-12-01 — proposed — drafted by the agent during the SDD setup, from the scaffold defaults.
- 2026-12-01 — `@/*` now points at `src/` (ADR-0005); source changed to `PROJECT-SPEC.md` §6 and NFR-11; still proposed.
- 2026-12-01 — accepted — consent: Krzysztof Drozdowski.

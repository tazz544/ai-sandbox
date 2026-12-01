---
id: ADR-NNNN
title: <Short title>
status: proposed
tags: []
date: YYYY-MM-DD
source: <where it was decided — spec id, handoff section, meeting, MR>
superseded_by:
---

# ADR-NNNN — <Short title>

<!-- Copy to docs/adr/NNNN-<kebab-title>.md (next free number), add the row to the index in README.md, keep `status: proposed` until a developer accepts it. Delete sections that stay empty — except Decision. Delete this comment. -->

## Decision

1–3 imperative sentences — the rule as it will be checked. This line is copied verbatim into the index.

## Why

- The reason, short. Link a longer analysis instead of restating it.

## Rejected

- Options considered and not taken — do not re-propose them.

## Consequences

- What this rules in and out; what the team must now do or stop doing.

## State

- Only while the code does not match the decision yet: where it differs and what to do meanwhile.

## Details

- Specifics, scope limits, and links to the handoffs or guidelines that implement it.

## Check

- How to detect a violation: a lint rule, a test, or a single read-only search command (e.g. `git grep --untracked -nE '<pattern>' <paths>`) — written so it runs unchanged in every shell the team uses (single quotes, no pipes).

## Changelog

- YYYY-MM-DD — proposed — <who drafted it, from which spec/task>.

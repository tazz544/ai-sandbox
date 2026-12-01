# 01 — Overview

## Purpose

Spec-Driven Development (SDD) makes an AI coding agent work from an explicit, reviewed specification instead of an ad-hoc prompt. The specification is a shared, versioned team artifact; the developer stays the decision-maker at every gate; the agent does the mechanical work and never advances the process on its own where a human decision is required.

The process optimises for:

- **Decisions before code** — prerequisites and open questions are surfaced while a fix is still cheap.
- **Frozen scope** — once approved, a spec changes only through a logged procedure.
- **Traceability** — requirements → acceptance criteria → tasks → verification rows, by fixed IDs.
- **Cheap feedback loops** — small checks after every task, heavy checks once, tests after acceptance.
- **Reuse over invention** — a repository pattern or a library feature wins over new code; a new pattern is an ADR, not a silent choice.

## Roles

| Role | Does | Never does |
| --- | --- | --- |
| **Developer** | Describes the feature, resolves `P#`/`Q#`/`A#`, accepts or dismisses audit findings, accepts `proposed` ADRs, types the five commands, checks the solution at acceptance | — |
| **Agent** | Creates and fills the spec, implements tasks, runs checks and audits, writes tests after acceptance, keeps statuses truthful, asks whenever something is not covered | Sets `Approved` or `Done` without the command; edits a frozen spec body without consent; accepts an ADR; works around a conflict |

## Developer commands

| Command | Effect |
| --- | --- |
| `approve <id>` | Spec `Draft → Approved` (after the plan audit and the entry criteria are met) |
| `implement <id>` | Spec `Approved → In progress`; the agent starts the task loop |
| `accept <id>` | The developer has checked the solution; `manual` rows → `pass`; the agent writes the unit tests |
| `handoff <id> <template>` | Optional: the agent writes `to-tests-handoff.md` from the named template |
| `done <id>` | Spec `Verification → Done` (only when every verification row is `pass`) |

Other developer inputs: `audit <id>` (run an audit on demand), `spec status` (read-only status report), answers to `P#`/`Q#`/`A#`, decisions on `proposed` ADRs.

## Lifecycle

```
Draft ──approve──▶ Approved ──implement──▶ In progress ◀──────▶ Blocked
                                              │  ▲
                              (code audit + End check)  │ fix tasks / fail
                                              ▼  │
                                          Verification ──accept──▶ (tests) ──done──▶ Done
Any status except Done ──user──▶ Abandoned
```

Details: [03-status-model.md](./03-status-model.md), [04-workflow.md](./04-workflow.md).

## When a spec is required

Small bugfixes and trivial changes do not require a spec. The agent judges; **when it is not obvious, it asks the developer before starting** ("spec or no spec?") instead of guessing.

## Sources of truth and precedence

The process assumes the repository has, in this order of precedence:

1. **Accepted ADRs** (`docs/adr/`) — binding architecture decisions.
2. **Binding area rules** — the project's agent guidelines: [`AGENTS.md`](../../AGENTS.md) and [README.md → Area rules](./README.md#area-rules).
3. **Component / code defaults** — rules the agent follows by default and may deviate from with a recorded reason: [README.md → Component and code defaults](./README.md#component-and-code-defaults).
4. **Specs** — `Done` specs are history, never a rule source; other specs are never a source of status, tasks or rules for the current one.
5. Anything else (developer documentation, the repository README) is out of the agent's scope unless the developer points to a specific file.

A conflict with level 1 or 2 triggers change control ([05-change-control.md](./05-change-control.md)); a deviation from level 3 is recorded in `Notes / Decisions` and work continues.

**The product documentation** — [`PROJECT-SPEC.md`](../../PROJECT-SPEC.md), the file the developer pointed to — is the source of **what** is built: the requirements (`FR-`, `NFR-`), the glossary, the weather rules, the data contracts and the feature order. Every spec traces its requirements to it and never restates or changes it. Its rules for agents are binding as area rules (level 2). Where it is unclear, contradicts itself or disagrees with an accepted ADR, the agent asks instead of choosing: [README.md → Product documentation](./README.md#product-documentation).

**The design** — [`docs/design.html`](../design.html) — is the source of how the UI **looks**: layout, colours, typography, icons and texts of the views `PROJECT-SPEC.md` §10 names. A spec that builds UI cites its boards and is accepted against them. It adds no scope by itself, and where it disagrees with `PROJECT-SPEC.md` or does not show what a spec needs, the agent asks: [README.md → Design](./README.md#design).

## Language

- Everything the agent reads as instructions (this process, skills, templates' structure, ADRs) is written in English.
- Developer-facing spec files (`spec.md`, `tasks.md`, `audit.md`, `to-tests-handoff.md`) are written in English.
- Status tokens, traceability IDs, template section headings, code identifiers and paths stay exactly as they are — whatever language the conversation with the developer is in.

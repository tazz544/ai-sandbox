# 07 — Decisions and ADRs

## Two kinds of decisions

| Kind | Where it goes | Example |
| --- | --- | --- |
| **Feature-local** | `tasks.md` → `Notes / Decisions`, dated | "2026-01-10 — kept the modal open after submit — the API returns the result asynchronously" |
| **Cross-cutting** — a new way to link, fetch, style, structure or name; a new dependency, a new area/zone or top-level source folder; anything other features would copy | an **ADR** in `docs/adr/`, never just a note | "Navigate only through the typed router API" |

## ADR rules

1. **Check the index** `docs/adr/README.md` first: an accepted ADR covers the need → apply it and cite its id in `spec.md` → Technical notes → `ADRs:`.
2. **None does** → draft `docs/adr/NNNN-<kebab-title>.md` from `docs/adr/_template.md` with `status: proposed`, add its index row, and **stop and ask the developer** (accept / change / drop).
   - In a spec: `P#. ADR-NNNN proposed — accept? — open`.
   - Mid-implementation: the task goes `blocked` (Notes: "awaiting ADR-NNNN"), the spec `Blocked`.
3. **A `proposed` ADR is not binding.** While one raised by a spec is pending, the spec cannot be `Approved` or enter `Verification`.
4. **The agent may only create `proposed` ADRs.** Accepting one, or changing an `accepted` ADR (including its State section), needs the developer's consent and a Changelog line in that ADR.
5. **Code that disagrees with an accepted ADR** where no State section records it → `P#` "follow ADR-NNNN or the current code?" — the developer's answer goes into that ADR (State / Changelog), not into the spec.
6. **Rejected means closed.** An option listed under an ADR's **Rejected** section is not proposed again — in review, in a spec, or by the agent.
7. **State says where the code lags.** Never copy a pattern an ADR's State section lists as a deviation.

## ADR lifecycle

```
proposed ──developer accepts──▶ accepted ──new ADR reverses it──▶ superseded by NNNN
    │
    └──developer rejects──▶ file + index row deleted; the option recorded under Rejected in the covering ADR
```

- Ids are never reused or renumbered. Two branches drafting the same number → the one merged second renumbers (file name, `id`, index row, the `P#` that cites it).
- Every change after acceptance gets a Changelog line: `YYYY-MM-DD — <change> — consent: <name>`.
- When code catches up with a decision, or a new deviation is found, the State section is updated (with consent).

Full process and file structure: [docs/adr/_template.md](../adr/_template.md), [docs/adr/README.md](../adr/README.md).

## `→ promote`

A cross-cutting finding that is **not an ADR question yet** — a candidate for an ADR or for a rule in the agent guidelines: a dated line in `Notes / Decisions` marked `→ promote`, listed in the final report of the skill. The developer decides where it goes. Developer documentation outside the agent's rule sources stays out of scope.

Typical sources of `→ promote` notes: a decision recovered from an old spec that matters again; a repeated deviation from a component default; a reuse the audit found that should become a rule.

## How the skills use ADRs

| Skill | ADR interaction |
| --- | --- |
| `spec-new` | reads the index and every accepted ADR touching the feature; cites ids in `ADRs:`; drafts `proposed` ADRs for uncovered needs with a `P#` |
| `spec-audit` | maps every sketch step / changed file to ADRs via tags; a contradiction or an uncovered pattern is a finding (`→ P#`); in mode code also checks index ↔ files and whether State/Changelog must change |
| `spec-implement` | applies the cited ADRs literally; a nearest pattern that contradicts an ADR is not copied — `blocked` and ask; `proposed` ADR pending → cannot enter `Verification` |
| `spec-status` | lists the `proposed` ADRs the spec waits for |

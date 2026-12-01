# 02 — Spec layout and naming

## Folder layout

```plain text
docs/specs/
  _template/                     # never edited: spec.md + tasks.md copied by `node scripts/sdd.mjs new`, audit.md by `node scripts/sdd.mjs add`
  YYYY-MM-DD-HHMMSS-<kebab-name>/  # one folder per feature
    spec.md                      # what & why — frozen from Approved
    tasks.md                     # how & progress — task and verification statuses
    audit.md                     # audit archive (skill spec-audit, modes plan and code) — never an input to implementation
    to-tests-handoff.md          # only on the developer's request (`handoff <id> <template>`)
```

Templates for each file: [docs/specs/_template/](../specs/_template/).

## ID rules

- **ID = folder name**, `YYYY-MM-DD-HHMMSS-<kebab-name>`, e.g. `2026-09-30-141502-user-profile`. Date and time = the moment of creation (local time, 24-hour), name = 2–4 kebab-case words. Several specs may be created on one day; the time keeps the folders sorted in the order of creation.
- The ID is **permanent**: never rename or delete a spec folder. A changed title goes to the `title:` field; a dropped spec gets status `Abandoned`. References between specs, commits and merge requests use the full ID.
- Same date, time and name already exists → append `-2`, `-3`.
- **All dates use ISO `YYYY-MM-DD`** — spec files, ADRs, Changelog lines, status notes. The time appears only in the ID; `created:` stays a date.
- **`_template/` is never edited** — not for one spec and not to make `lint` pass; the tools refuse it.

## Front matter

`spec.md`:

```yaml
id: YYYY-MM-DD-HHMMSS-feature-name  # permanent, equals the folder name
title: <Feature name>
status: Draft                  # the only place the spec status lives
owner: <name>                  # one owner at a time
ticket: <KEY-123 or empty>   # e.g. jira:, ticket:, issue:
created: YYYY-MM-DD
approved:                      # filled on `approve <id>`
```

`tasks.md`, `audit.md`: `spec: ./spec.md`; `audit.md` also has `last_run`. Fields are set through `node scripts/sdd.mjs set-field`, never by rewriting the file.

## Header links

Every file in a spec folder starts with front matter and a **one-line link block** to its siblings, the status tables and the process document (see the templates). The link line, the section intros and the fixed rows (`T0`, `TN`, `GATE`) stay **verbatim** — even when a clause does not apply to the spec (the intros are general rules that already say when they apply). `node scripts/sdd.mjs lint <id>` lists deviations from the template.

## Traceability IDs

| ID | Lives in | Meaning |
| --- | --- | --- |
| `R#` | `spec.md` → Requirements | Observable, testable requirement; ends with the `FR-` / `NFR-` ids of `PROJECT-SPEC.md` it delivers — `R1. … (FR-03)` |
| `AC#` | `spec.md` → Acceptance criteria | `AC# (R#) [auto|manual] — …` — references requirements and names the check type |
| `P#` | `spec.md` → Prerequisites | Must be resolved before `Approved`; ends with `open` · `resolved: <decision> (YYYY-MM-DD)` · `→ T<n>` |
| `Q#` | `spec.md` → Open questions | Must be resolved before `Approved`; `Q1. ~~question~~ → answer (YYYY-MM-DD)` |
| `T#` | `tasks.md` → Tasks | Task; fixed rows `T0` (preflight), `TT` (tests), `TN` (handoff) |
| `A#` | `audit.md` → Findings | Audit finding |

- **Never renumber.** A removed item stays struck through (`~~R3~~`) with a Changelog reference.
- `[auto]` = locked by a unit test written after acceptance; `[manual]` = checked by a person at acceptance.
- Every `R#` is covered by ≥1 AC and ≥1 task (`Covers` column); every `auto` AC is covered by the `TT` task; every AC has a Verification row of the same type.

## Git

- The spec directory is tracked; specs are shared team artifacts.
- Spec folder changes travel in the **same branch / merge request as the code they describe**. Creating and approving a spec may be its own commit.
- One spec = one `owner:` and one branch at a time. Parallel work on one spec → split it into separate specs.
- Review rule: a merge request that changes the body of an approved `spec.md` without a matching `Changelog` line is rejected.
- Status updates in `tasks.md`/`spec.md` are committed **together with the code they describe** — never in a later "sync" commit.
- The agent never commits unless asked. When a ticket key is required in commit messages, it is taken from the spec's `ticket`; no key → ask, never invent one.

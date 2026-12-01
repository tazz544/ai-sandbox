---
name: spec-new
description: Create a new feature spec in docs/specs/ (folder YYYY-MM-DD-HHMMSS-<name>) from a user description — no implementation; surfaces Prerequisites and Open questions and ends asking for approval. Also handles "approve <id>". Use for "new spec", "write a spec for…", "approve <id>".
---

# Create a new feature spec

Procedure: the SDD process documents in `docs/sdd/` (`02-spec-layout.md`, `04-workflow.md`, `05-change-control.md`, `06-tasks-and-checks.md`). Statuses and entry criteria: the Status tables in `docs/sdd/03-status-model.md`. Project rules: `AGENTS.md` and `docs/sdd/README.md` (product documentation, design, area rules, component defaults, vertical slice). Do not restate them. File tools: `node scripts/sdd.mjs …` — they report facts; every decision below is yours.

Run every step in order, in the same turn. A tool's output never ends or replaces a step — the spec is finished only at step 9.

1. **Is a spec needed?** Small bugfixes and trivial changes do not need one. If it is not obvious, ask the user before continuing.
2. **Avoid duplicates.** Run `node scripts/sdd.mjs list --active` (front matter only). Open a listed spec's `spec.md` only when its title or ticket overlaps the new feature. If an active spec overlaps, propose extending it instead of creating a new one; if the new spec would replace it, ask the user to set the old one `Abandoned`. `Done` and `Abandoned` specs are history — never a reason to block a new spec.
3. **Explore before writing** (nothing is created yet — a spec ID is permanent, so the folder comes only once the spec is needed and does not overlap). Other specs are a reference only: the nearest implementation and its patterns, or — as a last resort, after the accepted ADRs and the code — an earlier decision; a decision recovered there that matters again is a `→ promote` note, not something to copy silently.
   - read the sections of `PROJECT-SPEC.md` the feature delivers and relies on: its feature `F#` in §12, the `FR-`/`NFR-` requirements, and — where touched — the glossary (§2), the weather rules (§5), the contracts (§7), the data sources (§8), the design guidelines (§10). How specs use it: `docs/sdd/README.md` → Product documentation;
   - the feature builds UI → read the boards that show it (`.design/board-<n>.html`; the board list and the rules: `docs/sdd/README.md` → Design). Never read `docs/design.html` itself — its content is compressed; `.design/` missing → `node scripts/design.mjs` writes it;
   - read the ADR index `docs/adr/README.md` and open every accepted ADR whose tags or decision touch the feature (State sections included);
   - read the project's area rules for the touched areas (`AGENTS.md`, `docs/sdd/README.md` → Area rules);
   - find the nearest existing implementation to reuse — and check it against the accepted ADRs: a reference that contradicts one (or that an ADR's State lists as a deviation) is not a reference — `spec-audit` routes it (step 8);
   - for every navigation, data access and state change the feature needs, find the API that does it (repo symbol or installed library) — Technical notes name it, never "redirect" or "store utilities" alone. For Next.js APIs read the installed docs in `node_modules/next/dist/docs/` — never name one from memory;
   - check `package.json` for the dependencies the feature needs.
4. **Create the folder:** `node scripts/sdd.mjs new <kebab-name> --ticket <KEY> --title "<title>"` (2–4 kebab words; omit `--ticket` only when the user gave no key; a title with shell-special characters → omit `--title` and fill `title:` and the H1 with the file tools). It creates `spec.md` and `tasks.md` with the front matter and headings filled; never `audit.md` (`spec-audit`, step 8).

   **From here on, edit the scaffolded files section by section with the file tools — never rewrite `spec.md` or `tasks.md` whole.** Replace the sample lines (the Summary and Motivation text, every list item such as `R1. ...`, `P1. ... — open` or the Technical-notes descriptions, the `<…>` task rows); keep the header link line, the section intros, the `## Tasks` rule bullets, T0, TN and the `GATE` row verbatim — **even when a clause does not apply to this spec**. When `lint` reports a line that differs, restore exactly the fragment it names.

5. **Fill `spec.md`:** requirements as `R#`, ACs as `AC# (R#) [auto|manual]`, Technical notes with real paths and a reference implementation.
   - Every `R#` ends with the `FR-`/`NFR-` ids of `PROJECT-SPEC.md` it delivers — `R1. … (FR-03)`; the Given/When/Then lines of an `FR` become ACs. Take names, types, thresholds, error codes and texts from the document literally and cite the section in Technical notes → `Product documentation:` — do not copy it. A requirement no id covers → `Q#` (new scope?).
   - `PROJECT-SPEC.md` unclear, silent or contradictory on something the feature needs → a `Q#` **and** the same question appended as a checkbox item (`- [ ] …`) under §12 → "Otwarte pytania" of `PROJECT-SPEC.md` — the only edit of that file this skill makes. Never guess.
   - A spec that builds UI: Technical notes → `Design:` names the boards (number and title); every view it builds has at least one `[manual]` AC "matches board <n> at 1440 px in the dark theme". Something the feature needs that no board shows (a mobile layout, the light theme, a state), a board that disagrees with `PROJECT-SPEC.md`, or a board that shows more than the document requires → a `Q#` (for a gap, also the checkbox under §12 "Otwarte pytania") — never an invented design, never silent scope.
   - `[auto]` = locked by a unit test written after acceptance; `[manual]` = checked by a person at acceptance. Every AC states an observable outcome (the URL the user lands on, the text shown, the request sent) — not an internal call. Do not name test files or titles — the Tests step writes them.
   - Cite every accepted ADR the spec applies in Technical notes → `ADRs:` (ids). Where an ADR has a State section for the area, apply it.
   - A need no accepted ADR covers — a new way to link, fetch, style, structure or name; a new dependency, area or top-level source folder → draft `docs/adr/NNNN-<kebab-title>.md` as `proposed` and add its index row, add `P#. ADR-NNNN proposed — accept? — open`, and ask the developer. Never assume.
   - Code that disagrees with an accepted ADR where no State section records it → `P#` "follow ADR-NNNN or the current code?" — the developer's answer goes into that ADR (State/Changelog), not into the spec.
   - Anything missing from the repo, or conflicting with an accepted ADR or a binding area rule → **Prerequisites** or **Open questions** — never assume.
   - A deliberate deviation from a component default → **Deviations from guidelines** with a reason; it does not block approval.
6. **Draft `tasks.md`:** replace the sample rows `T1`/`T2` with the vertical slices (`Covers`; no tests and no commands in a slice) between T0 and `TT`; `TT` `Covers` = every `auto` AC; T0 and `TN` stay as they are; all statuses `todo`. Verification: one row per AC (`auto` rows keep the template evidence text until the Tests step; `manual` rows say how to check) and the `GATE` row, all `pending`.
7. **Check before finishing.**
   - `node scripts/sdd.mjs lint <id>` — fix every deviation it lists by editing in place and run it again until it reports no deviations.
   - `node scripts/sdd.mjs trace <id>` — read the links and judge them yourself: every `R#` has ≥1 AC and ≥1 task; every `auto` AC is in `TT` Covers; every AC has a Verification row of the same type; no Verification row is left without an AC.
   - Then the self-check:
     - every `R#` is observable and testable and cites its `FR-`/`NFR-` ids; every AC states an observable outcome; every `FR`/`NFR` of the feature (`PROJECT-SPEC.md` §12, "Pokrywa") is delivered by an `R#` or listed under Out of scope with the spec that will deliver it;
     - nothing contradicts an accepted ADR (including its Rejected section) or a binding area rule;
     - every id in `ADRs:` exists in the index and is `accepted`;
     - the spec introduces no pattern (area, top-level folder, file-naming pattern, dependency, way to link/fetch/style) that no accepted ADR covers — if it does, a `proposed` ADR and its `P#` exist;
     - the task list stays small (~10 tasks); otherwise propose splitting into several specs.
8. **Audit.** Run `spec-audit` (mode plan). Apply its findings as `P#` / `Q#` / Technical-notes edits, then run `lint <id>` once more.
9. **Reply. Do NOT implement anything.** Write only the spec folder and the `proposed` ADRs with their index rows (step 5). Status stays `Draft`. Reply with: spec path, a 3-line summary, the audit summary, open `P#` and `Q#`, the `proposed` ADRs drafted (id, one-line decision — each waits for a developer), any `→ promote` notes, and: "Resolve the open items, then reply `approve <id>`."

## On `approve <id>`

1. Run `spec-audit` (mode plan) — always; already-decided findings are not raised again (`spec-audit` → Decided before).
2. That run produced any new finding — including a Technical-notes edit → refuse the approval and list the findings. **Never edit and approve in the same turn.**
3. Check the `Approved` entry criteria from the status table yourself, from these facts:
   - `node scripts/sdd.mjs items <id> P --open` and `node scripts/sdd.mjs items <id> Q --open` — nothing open;
   - `node scripts/sdd.mjs table <id> findings` — every `A#` resolved;
   - `node scripts/sdd.mjs find <id> "proposed"` and `node scripts/sdd.mjs adrs <ADR-NNNN …>` — no `proposed` ADR raised by this spec still `proposed` (each was accepted, changed or dropped by a developer); the Prerequisites intro's template `ADR-NNNN` hit does not count;
   - `node scripts/sdd.mjs trace <id>` — every `R#` has an AC and a task;
   - `node scripts/sdd.mjs lint <id>` — no deviations.

   If not met: refuse and list what is missing, with the audit summary.

4. If met: `node scripts/sdd.mjs set-field <id> spec status Approved` and `node scripts/sdd.mjs set-field <id> spec approved today`, and include the audit summary in the reply.

## While refining a `Draft`

Edit sections in place (never rewrite a file whole); no audit runs until `approve <id>` (or an explicit `audit <id>`). Run `lint <id>` before replying.

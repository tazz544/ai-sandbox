# 05 — Change control

## What is editable when

- **`Draft`:** `spec.md` and `tasks.md` may be edited freely; no Changelog entries.
- **From `Approved` on, the body of `spec.md` is frozen.** Outside the procedure below the agent may change only the `status` and `approved` fields.- **`tasks.md`:** the agent may add, split or reorder tasks, recording why in `Notes / Decisions`. Dropping a task that covers an `R#`/`AC#`, or removing a Verification row, is a **scope change** and requires consent.
- **`Done`:** immutable. A `Done` spec is a historical record, never a rule source.

## The procedure (any change to a frozen spec)

1. **Stop.** Set the current task to `blocked` (Notes: "awaiting spec change") and the spec to `Blocked`.
2. **Propose** the exact change (section, old → new) and why.
3. **Apply only after the developer's explicit consent.**
4. **Add a Changelog line:** `YYYY-MM-DD — <what changed> — <why> — consent: <user>`.
5. **Update the affected tasks and Verification rows** (an accepted row the change affects goes back to `pending`), return to `In progress`.

## What triggers the procedure

| Situation | Procedure? |
| --- | --- |
| A requirement or AC must change, be added or removed | yes |
| A conflict between the spec and an **accepted ADR** or a **binding area rule** | yes |
| A problem at acceptance shows the spec itself is wrong | yes |
| A code-audit proposal that changes behaviour or scope | yes |
| Deviating from a **component / code default** | no — record it with a reason in `Notes / Decisions` and continue |
| Adding, splitting or reordering tasks | no — note in `Notes / Decisions` |
| Dropping a task that covers an `R#`/`AC#` | yes (consent) |

## Changelog format

`spec.md` → `## Changelog` — empty until `Approved`. Afterwards one line per change to the file body:

```
YYYY-MM-DD — <what changed> — <why> — consent: <user>
YYYY-MM-DD — Abandoned, replaced by <new id> — consent: <user>
```

A removed item is never deleted — it stays struck through (`~~R3~~`) with a Changelog reference; IDs are never reused.

## Related specs

- Specs are not linked formally. Mention a related spec by its ID in the text (`Motivation`, `Technical notes`) when it helps the reader.
- An active spec (any status except `Done` and `Abandoned`) replaced by a new one → the developer sets it `Abandoned`; the agent records the reason in its `Changelog`.
- `Done` specs are never edited — they are historical.
- Spec work concerns **one spec at a time**. Other specs are read only as a reference while gathering knowledge (the nearest implementation and its patterns), or as a last resort for an earlier decision, after the accepted ADRs and the code. A decision recovered from an old spec that matters again is a `→ promote` note ([07-decisions-and-adr.md](./07-decisions-and-adr.md)), never copied silently.

---
spec: ./spec.md
last_run: 2026-12-01
---

> **Spec:** [spec.md](./spec.md) · **Tasks:** [tasks.md](./tasks.md) · **Skill:** [`spec-audit`](../../../.cursor/skills/spec-audit/SKILL.md)

Audit archive (`spec-audit`) — never an input to implementation or Verification. Findings go to `spec.md` (`P#`/`Q#`/Technical notes), to `tasks.md` (Notes / Decisions, fix tasks from the code audit) or to ADRs (with the developer's consent); this file only records them.

# Audit — 2026-12-01-124720-profiles-and-sharing

## Runs

One row per run, newest at the bottom.

| Run | Date       | Mode        | Trigger                                     |
| --- | ---------- | ----------- | ------------------------------------------- |
| 1   | 2026-12-01 | plan        | spec-new                                    |

## Sketch

The sketch from the last `plan` run — a separate block per task. It is not a contract. Every step names a concrete API (a repo symbol or a library API); "redirect" or "store utilities" without a name is not a step.

Symbols of the earlier specs are named as their specs name them (F2: `aggregate`, `src/domain/profiles.ts`, `texts`; F6: `ResultPanel`, `SegmentsBar`, `StatusBadge`); the planner shell, form and assessment query of F5 are named by role — F5 was drafted at the same time and T0 records its file names.

### T1 — Own-profile store

- Files: `src/domain/schemas.ts` (profile schema added), `src/features/profiles/customProfilesStore.ts` (new), `src/features/profiles/useProfiles.ts` (new).
- Steps:
  - profile schema → `z.object({ id, name, builtIn, thresholds })` in `src/domain/schemas.ts` (`zod`); the marginal-versus-NO-GO rule → `superRefine` (Q13).
  - read → `localStorage.getItem('heliroute:custom-profiles:v1')` → `JSON.parse` in `try/catch` → `z.array(<profile schema>).safeParse()`; a failure of any step → the empty list.
  - write → `localStorage.setItem(key, JSON.stringify(profiles))` in `try/catch`; the result (saved / not saved) is returned to the caller; the module then calls its subscribers.
  - subscribe → the module's own listener set + `window.addEventListener('storage', listener)` for a change made in another tab.
  - React binding → `useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)` from `react` in `useProfiles()`; `getSnapshot` returns the cached array while the stored string is unchanged; `getServerSnapshot` returns one constant empty array.
  - one list → `useProfiles()` returns the two built-in profiles of `src/domain/profiles.ts` followed by the stored ones, and `save(profile)`, `remove(id)`.
- Context: the store is a plain module (no React); components reach it only through `useProfiles()`.
- Cross-cutting artifacts: the localStorage key `heliroute:custom-profiles:v1`.

### T2 — Local recalculation

- Files: `src/domain/assess.ts` (`recalculateAssessment` added), the assessment query of F5 (`src/features/planner/`), `src/features/result/ResultPanel.tsx`.
- Steps:
  - recalculate → `recalculateAssessment(assessment, profile)` calls `aggregate(assessment.points.map(({ point, weather }) => ({ point, weather })), profile, assessment.request.flight)` and returns `{ ...assessment, ...result, request: { ...assessment.request, profileId: profile.id } }`.
  - query key → the route and the flight parameters (and the scenario), without `profileId`; the POST body still carries a `profileId` (P2).
  - shown result → `useQuery({ ...<assessment query options of F5>, select })` from `@tanstack/react-query`, `select = useCallback((data) => recalculateAssessment(data, profile), [profile])`; `ResultPanel` passes the selected data and the profile to the result components as props.
- Context: `src/domain/assess.ts` imports nothing from React or Next.js (ADR-0008).
- Cross-cutting artifacts: —

### T3 — `ProfileSelector`

- Files: `src/features/profiles/ProfileSelector.tsx` (new), the planner form of F5, `src/features/result/ResultPanel.tsx`, `src/shared/texts.ts`.
- Steps:
  - options → `useProfiles()` (T1).
  - control → the shadcn/ui `Select` with a `Label` (the same control F5 uses for its profile field).
  - selected profile → one `useState` of the planner shell (next to the submitted request), passed down as `value` / `onChange`; the planner form field and the result's select both use it.
  - result block → label „Profil minimów”, the link „Edytuj progi” (opens the dialog of T4), the hint of board 2 — texts from `texts`.
- Context: —
- Cross-cutting artifacts: `texts` — the hint of board 2.

### T4 — Modal "Profile minimów"

- Files: `src/features/profiles/ProfilesDialog.tsx`, `src/features/profiles/ProfileList.tsx` (new), the header and planner shell of F5, `src/shared/ui/dialog.tsx` (shadcn CLI, if not there yet), `src/shared/texts.ts`.
- Steps:
  - dialog → the shadcn/ui `Dialog` (title, description, close button), controlled `open`.
  - open from three places → one `useState` in the planner shell, exposed through a React context (`createContext` + `use`) as `openProfiles(profileId?)`; the header button and both "Edytuj progi" links call it.
  - list → `useProfiles()`; a profile button per entry with `aria-pressed`; the profile shown in the editor → `useState` inside the dialog, initially the selected profile.
  - responsive layout → Tailwind breakpoints (Q17).
- Context: the header must render inside the provider — if F5 renders the header outside the planner shell, the provider moves up to the client providers component of F5 (T0 records where).
- Cross-cutting artifacts: `texts` — the modal header and list texts of board 4.

### T5 — `ThresholdEditor`

- Files: `src/features/profiles/ThresholdEditor.tsx` (new), `src/domain/schemas.ts`, `src/shared/texts.ts`.
- Steps:
  - form → `useForm({ resolver: zodResolver(<profile schema>), defaultValues: profile })` (`react-hook-form`, `@hookform/resolvers/zod`); the editor is mounted with `key={profile.id}`, so another profile starts a fresh form.
  - fields → the shadcn/ui `Input` through `register('thresholds.R-VIS.marginal', { valueAsNumber: true })` and so on, each with its `aria-label` from `texts`; the fixed cells are plain text.
  - errors → `formState.errors` under the field, `aria-invalid` on it.
  - changed-value dot → `useWatch({ control })` compared with the thresholds of the base profile (Q10).
  - read-only → `disabled` fields for a profile with `builtIn: true` (Q12).
  - "Zapisz i przelicz" → `handleSubmit` → `save(profile)` of `useProfiles()` → the selected-profile setter of T3 → close the dialog (Q14); the shown result changes through the `select` of T2, with no request.
  - "Anuluj" → close the dialog; the form state is dropped with the unmount.
- Context: —
- Cross-cutting artifacts: `texts` — the grid texts and field labels of board 4, the validation messages (Q13).

### T6 — Profile actions

- Files: `src/features/profiles/ProfilesDialog.tsx`, `src/features/profiles/ProfileList.tsx`, `src/features/profiles/customProfilesStore.ts`, `src/shared/texts.ts`.
- Steps:
  - "Nowy profil" / "Duplikuj" → a copy of the base profile with `id: crypto.randomUUID()`, `builtIn: false` and the default name (Q11) → `save()` → shown in the editor.
  - "Usuń profil" → confirmation (Q15) → `remove(id)`; when the removed profile was selected → the selected-profile setter of T3 with `standard-vfr`.
  - „Na bazie … · n zmian” → the number of thresholds that differ from the base profile, counted in render (Q10).
- Context: —
- Cross-cutting artifacts: `texts` — default names, the confirmation, the "n zmian" forms.

### T7 — Impact preview

- Files: `src/features/profiles/ProfileImpact.tsx` (new), `src/shared/texts.ts`.
- Steps:
  - current result → `useQuery(<assessment query options of F5>)` without `select` — the response as cached; no data → the section is not rendered (Q16).
  - two columns → `useMemo(() => recalculateAssessment(data, profile), [data, profile])` for the compared profile and for the form values of T5 (passed in from `useWatch`; only values that pass the schema's `safeParse`).
  - display → `StatusBadge` and `SegmentsBar` of F6; counters from the `segments` of each result.
  - summary line → the template of Q16.
- Context: —
- Cross-cutting artifacts: `texts` — the section title, „Przeliczone lokalnie, bez pobierania pogody”, the summary template.

### T8 — URL state

- Files: `src/features/planner/urlState.ts` (new), the planner shell of F5.
- Steps:
  - state → params → `new URLSearchParams(window.location.search)`, `set()` for the parameters of Q2, every other parameter (`scenario`) left as it is → `toString()`.
  - params → state → `get()` per parameter, numbers through `Number()`, then the `RouteRequest` schema's `safeParse` (F4) — the same schema as the form; a failure returns the values that parsed, for the form to show.
  - write → `window.history.replaceState(null, '', '?' + params)` in the submit handler of the form and in the selected-profile setter while a result is shown (Q3).
- Context: `urlState.ts` is a plain module; only the planner shell calls it.
- Cross-cutting artifacts: the search-param names (Q2).

### T9 — Opening a link

- Files: `src/features/planner/SharedLinkNotice.tsx` (new), the planner shell and form of F5, `src/shared/ui/alert.tsx` (shadcn CLI), `src/shared/texts.ts`.
- Steps:
  - read → `useSearchParams()` from `next/navigation` in the planner shell (inside its `<Suspense>` boundary) → `urlState` parse (T8).
  - fill the form → the parsed values as the `defaultValues` of the F5 form (`useForm`).
  - start the assessment → a complete, valid state is the initial value of the shell's "submitted request" (`useState` initialiser), so the F5 query is `enabled` on the first render — no effect, no click.
  - selected profile → the `profile` parameter, resolved against `useProfiles()` (Q6, Q20).
  - notice → the shadcn/ui `Alert` with `role="status"`, shown when the page was loaded with a complete state (Q7); times formatted with the local/UTC formatting of F5.
- Context: —
- Cross-cutting artifacts: `texts` — the three texts of state 8.

### T10 — "Udostępnij link"

- Files: `src/features/result/ShareLinkButton.tsx` (new), `src/features/result/ResultPanel.tsx`, `src/shared/texts.ts`.
- Steps:
  - button → the shadcn/ui `Button` with the link icon of board 2.
  - copy → `navigator.clipboard.writeText(window.location.href)` in the click handler; the address is read in the handler, without `useSearchParams`.
  - feedback → `useState` for the confirmation shown after the promise resolves, and for the fallback when it rejects (Q8).
- Context: —
- Cross-cutting artifacts: `texts` — „Udostępnij link”, the feedback texts (Q8).

## Findings

| A#  | Check                                     | Item        | Evidence                                    | Outcome                    |
| --- | ----------------------------------------- | ----------- | ------------------------------------------- | -------------------------- |
| A1  | ADR | T1 | Reading and writing `localStorage` is a way to store data that no accepted ADR covers — the index (`docs/adr/README.md`) has no ADR on browser storage; ADR-0010 covers server state only, ADR-0008 lists no place for it | → P5 (ADR-0023 `proposed`) |
| A2  | ADR | T8, T9 | Query state in the URL is a new way to keep and link state — the only accepted `routing` ADR is ADR-0005 (App Router in `src/app/`), which does not say how search params are read or written | → P4 (ADR-0022 `proposed`) |
| A3  | ADR | T2 | The first draft put `recalculateAssessment.ts` in `src/features/profiles/`; ADR-0008 Consequences: `src/features/` holds "the UI of each feature", `src/domain/` holds `assess.ts`, and the domain logic is shared by server and browser — a pure function over `aggregate()` belongs in `src/domain/assess.ts` | → Technical notes (shown 2026-12-01) |
| A4  | Reuse | T1–T10 | Every symbol the sketch reuses (`aggregate`, the built-in profiles, `texts`, the `RouteRequest` schema, the planner shell and query, `ResultPanel`) is missing: the source tree holds only `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css` | → P1 |
| A5  | Reuse | T7 | The impact preview shows a status with icon and label, a segment bar and counters — spec `2026-12-01-124716-result-view` creates `StatusBadge` / `StatusIcon` in `src/shared/` and `SegmentsBar` in `src/features/result/` (its `spec.md` → Affected areas); the first draft named no component | → Technical notes (shown 2026-12-01) |
| A6  | Library-native | T2 | `select` of `useQuery`: "does not affect what gets stored in the query cache … will only run if `data` changed, or if the reference to the `select` function itself changes. To optimize, memoize the function" — `@tanstack/query-core@5.108.4`, `node_modules/@tanstack/query-core/build/modern/hydration-DArUEfp7.d.ts:838-844`. It replaces a recalculated copy in state; the function must be memoized on the profile | → Technical notes (shown 2026-12-01) |
| A7  | Library-native | T1, T9 | `useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot?)` exists — `@types/react@19.3.3`, `node_modules/@types/react/index.d.ts:1931-1935` — but the installed packages do not say which snapshot the first browser render uses inside the `useSearchParams` boundary, which is client-side rendered (`next@16.4.6`, `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-search-params.md:86`); a link naming an own profile depends on it | → Q20 (unverified) |
| A8  | Library-native | T9 | "the boundary is client-side rendered only when the rest of the route is prerendered" — `use-search-params.md:86`: with the planner shell inside the `useSearchParams` boundary the prerendered HTML holds the fallback, not the form. The alternative (`searchParams` prop + `use()`, `use-search-params.md:186`) renders the page at request time (`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md:119`). The choice is the decision of ADR-0022; its Consequences now state the effect | → P4 |
| A9  | Library-native | T9 | "With Cache Components enabled, Next.js also prerenders Client Components. Keep a query needed during the initial render behind Suspense" — `node_modules/next/dist/docs/01-app/02-guides/client-side-data-fetching/tanstack-query.md:369`; the query that a link starts on the first render must stay inside the shell's `<Suspense>` boundary, started by `enabled` (`:87`) | → Technical notes (shown 2026-12-01) |
| A10 | ADR | T9 | The notice of state 8 is a box with an icon, a title and a text, `role="status"` (`.design/board-5.html:621-634`); ADR-0017 Consequences: "A basic control … is taken from shadcn/ui before one is written by hand" — the first draft built it by hand | → P6 (`alert` added) |
| A11 | Simplicity | T3, T8 | Compared: the selected profile held in the planner shell and mirrored into the address (two holders kept in step) versus the address as its only holder, read with `useSearchParams` and written with `replaceState` (ADR-0022, `node_modules/next/dist/docs/01-app/01-getting-started/04-linking-and-navigating.md:348`) — possible only if the address is written on every change | → Q3 |
| A12 | Product documentation | T6 | „Na bazie Standardowy VFR · 9 zmian” (`.design/board-4.html:54`) is the only form on the board; the texts for other counts (1, 2–4, none) are on no board and not in `PROJECT-SPEC.md` §10 — NFR-08 keeps every text in `src/shared/texts.ts`, so they must be given | → Q10 |

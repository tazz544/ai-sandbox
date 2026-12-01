# 08 — Tooling: the spec CLI (`node scripts/sdd.mjs`)

The skills call a small command-line tool — `node scripts/sdd.mjs` — for the mechanical part of spec work: listing specs, reading front matter, items and tables of one spec, searching one spec, listing the files the branch changed, scaffolding a spec, copying a template file, setting front-matter fields and table cells, and checking a spec against the template format. This file is the **contract** the tool satisfies and the **catalogue** of commands the skills use. The implementation is [`scripts/sdd.mjs`](../../scripts/sdd.mjs) — a dependency-free Node script; `node scripts/sdd.mjs <command> --help` describes one command, `node scripts/sdd.mjs --help` lists them.

## Rules

- **Tools report facts; skills decide.** A command prints what the files say, or makes the one change it names. What a fact means — an invariant broken, an entry criterion met, which step comes next — is decided by the skill from the Status tables and the process documents. A command's output never ends or replaces a skill step.
- **Structured parts through the tools, prose with the file tools.** Front-matter fields (`status`, `approved`, `last_run`, …) → `set-field`; the Status and Checked by cells of the Tasks and Verification tables → `set-cell`; a new spec folder → `new`; `audit.md` → `add`. Body text is edited with the agent's file-editing tools, section by section — never by rewriting a whole spec file.
- **Templates are never changed.** The files in `docs/specs/_template/` are copied by `new` and `add` and compared by `lint`; they are never edited. Every per-spec command refuses `_template` (and any folder starting with `_`).
- **No improvised terminal commands** to list, read, search or copy spec or ADR files, or to list the files the branch changed — use the tool. This keeps the agent's actions reproducible and allowlist-friendly.
- **Real ADR ids only.** The Prerequisites intro of every spec contains the template text `ADR-NNNN proposed`; a `find <id> "proposed"` hit counts only when it names a real `ADR-0000`-style id.
- **One spec at a time.** Per-spec commands take one `<id>`.
- **Exit codes:** `0` = the command ran (a finding is output, not a failure); `2` = the command could not run — wrong usage, an unknown spec or git ref, or a refused write (`_template`, an existing `audit.md`, a table row with more cells than columns) — the message says why, and nothing was written. Values may start with `-`; only the options a command lists are options, and a value is always one line. Write commands keep every line ending of the file and print `unchanged` (writing nothing) when the value is already there.
- **Same behaviour in every shell** the team uses, from any folder of the repository.

## Command catalogue

Read commands:

| Command | Output |
| --- | --- |
| `list [--active] [--ticket <KEY>]` | Every spec folder with id, title, status, ticket, owner, created from the `spec.md` front matter, newest first. `--active`: a status that is not `Done`/`Abandoned`. `--ticket`: only specs with that key. |
| `fields <id> <spec|tasks|audit>` | The front matter of one spec file as `key: value` lines, values as written. `(no file)` when the file does not exist. |
| `items <id> <R|AC|P|Q> [--open]` | The `R#`, `AC#`, `P#` or `Q#` items of `spec.md` with their state — `struck` (`~~R3~~`), for `P#`/`Q#` `open` or `resolved` read from the template markers (`— open`, `resolved:`, `→ T<n>`, `~~question~~ → answer`), otherwise `active` — AC refs and `[auto|manual]`, and the first line of text. `--open`: only open `P#`/`Q#`. |
| `table <id> <tasks|verification|runs|findings> [--full]` | One spec table as rows: tasks and verification (`tasks.md`), runs and findings (`audit.md`). Columns found by header name. Long cells cut unless `--full`. |
| `trace <id>` | The links between `R#`, `AC#`, tasks and Verification rows as written: per `R#` its ACs and the tasks whose Covers name it; per `AC#` its type, its Verification row (type, status) and whether `TT` covers it; then the `TT` and `GATE` rows. Struck items left out. Facts only — no verdicts. |
| `find <id> <text> [--in spec|tasks|audit|handoff]` | Lines of one spec folder that contain `<text>` (case-sensitive), with file and line number. |
| `adrs [ADR-NNNN ...]` | ADRs from `docs/adr/`: id, title, status in the file, status in the index, date, file — all or the ids given. A file without an index row shows `no row`, an index row without a file shows `no file`. |
| `changed <target> [--code] [--status]` | The changed-file set: every path the branch changed against `<target>` (`<target>...HEAD`, committed work included), plus uncommitted and untracked files, deleted files left out, one per line, sorted. `--code`: only source files (`.ts`, `.tsx`, `.mts`, `.cts`, `.js`, `.jsx`, `.mjs`, `.cjs`). `--status`: per path its status (`A`, `M`, `R old → new`, `D`, `?`), uncommitted marker, `+added −removed`. Read-only; runs git itself. |
| `diff <target> <path|glob> ... [--page <n>]` | The zero-context hunks of the changed files matching the paths — the merge base against the working tree. Long diffs come in pages of 300 lines (`--page <n>`). Read-only. |
| `lint <id>` | Format deviations of one spec folder from `_template/` (read at runtime): front-matter fields and tokens, header link lines, section headings, template text that must stay verbatim (section intros, the `## Tasks` rules, `T0` and `TN` rows, the evidence text of pending `auto` rows), `TT` and `GATE` rows, sample lines left (also in `audit.md`), Status cells that are not status tokens. An edited verbatim line is reported with its line number and the fragment that differs; a missing line is quoted in full. Ends with `no deviations` or the count. |

Write commands:

| Command | Effect |
| --- | --- |
| `new <kebab-name> [--ticket <KEY>] [--title "<title>"] [--owner "<name>"] [--dry-run]` | Creates `docs/specs/<YYYY-MM-DD>-<HHMMSS>-<kebab-name>/` (the local date and time of creation; 2–4 kebab words; `-2`, `-3` when taken) with `spec.md` and `tasks.md` copied from `_template/`: front matter `id`, `created`, `owner` (VCS user unless `--owner`), ticket and title filled, `<id>` replaced in headings only, template line endings kept. Never creates `audit.md`. |
| `add <id> audit` | Copies `_template/audit.md` into an existing spec folder, `<id>` replaced in headings only. Refuses when the file exists. |
| `set-field <id> <spec|tasks|audit> <field> <value|today>` | Sets one front-matter field the file's template defines (`id` is permanent and refused). `status` in `spec.md` must be a status token; date fields take `YYYY-MM-DD`, `today` or `""` to clear. Only that line changes; prints `old → new` or `unchanged`. |
| `set-cell <id> <tasks|verification> <row-id> <column> <value> [--today]` | Sets one cell of the Tasks or Verification table in `tasks.md`, the row found by its first column (`T3`, `TT`, `AC2`, `GATE`), the column by its header. A Status value must be a status token. `--today` appends ` (YYYY-MM-DD)` so no parentheses need typing. Re-aligns the table if it was aligned; prints `old → new` or `unchanged`. |

## The design tool (`node scripts/design.mjs`)

A second, separate script. [`docs/design.html`](../design.html) is a self-contained export in which every board is stored gzip-compressed, so the file tools cannot read or search it. The script unpacks it.

| Command | Effect |
| --- | --- |
| `node scripts/design.mjs` | Writes every board of `docs/design.html` to `.design/board-<n>.html` (boards from an earlier run are removed first) and prints `board | title | size | file`, one line per board. Takes no arguments. |

- The output is a **reading copy**: the board's markup with every tag on its own line and the export's escaped names restored (`<sc-raw-td>` → `<td>`, `sc-camel-view-box` → `viewBox`). Nothing else is changed.
- `.design/` is part of the repository — committed, never edited by hand. It is not kept in step with `docs/design.html` automatically: the script is run in the same change that changes the design. The same input always gives the same files, so running it again changes nothing; boards that differ after a run mean the committed copy was out of date — report it to the developer.
- Exit codes as above: `0` = the boards were written; `2` = the file is missing or is not in the expected export format, and nothing was written.
- How the process uses the boards: [README.md → Design](./README.md#design).

## Implementation notes

- Project values (directories, the ticket field, source extensions, status tokens) are the constants at the top of `scripts/sdd.mjs`.
- `changed` and `diff` need a commit on the current branch and an existing `<target>` ref; without them they exit with `2` and say which one is missing.
- `lint` reads `_template/` at runtime, so a template change (made by a developer, never for one spec) changes what `lint` expects.
- There is no library-lookup helper: for the audit's "installed package first" rule the agent reads the installed docs and declaration files directly (`node_modules/next/dist/docs/`, `node_modules/<package>/`) and cites `path:line`.

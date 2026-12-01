# Appendix — IDE command allowlists and shell-safe arguments

An IDE agent integration runs a terminal command without a confirmation prompt only when it matches an **allowlist** and contains no shell-special characters. The following conventions let the SDD checks and tool calls run unattended; they also make the commands reproducible across shells.

## Conventions

- **One command per call.** Never chain (`&&`, `;`), pipe (`|`) or redirect (`>`, `2>&1`) a check or tool command.
- **Project scripts, not ad-hoc runners.** Checks are invoked through the project's script entries (`npm run lint:files --`, `npm run test:files --`, …) typed exactly as mapped — not through an ad-hoc package runner, not with extra flags.
- **File arguments** go after the script's separator (e.g. `--`), separated by spaces, with forward slashes.
- **Paths with shell-special characters** (`$`, parentheses, brackets) go in **single quotes** — otherwise the shell expands them and the command runs on a wrong path. In this project that is every dynamic segment and route group: `'src/app/blog/[slug]/page.tsx'`, `'src/app/(marketing)/page.tsx'`.
- **No special characters in tool arguments:** `( ) < > { } ; & | $` and backticks. In particular:
  - never type a date in parentheses — use the tool's `--today` option (`set-cell … "Checked by" <name> --today` → `<name> (YYYY-MM-DD)`);
  - a value that needs such characters — a test evidence line (`file > describe > title`), a title with parentheses — is written with the agent's file-editing tools in place instead (`new` without `--title`, then fill `title:` and the H1 by editing).
- **Globs instead of refused characters:** where a tool accepts `*`, use it in place of a character the allowlist refuses (e.g. `'src/app/blog/*slug*/page.tsx'` for a path containing `[slug]`); in a shell that expands `*` itself, single-quote the argument.
- **No improvised listing/searching/copying commands** (`ls`, `Get-ChildItem`, `grep`, `Select-String`, `cp`, `Copy-Item`, `git diff`, `git log`) for spec or ADR files — the `node scripts/sdd.mjs` commands cover these needs and can be allowlisted once.
- **ADR Check commands** are a single read-only search (`git grep --untracked -nE '<pattern>' <paths>`, or `git ls-files --cached --others <paths>` for files that must not exist), single quotes only, no pipes; exclusions via a pathspec (`':!<path>'`) or a regex lookahead, not via `| grep -v`.

## Allowlist entries to consider

| Pattern | Purpose |
| --- | --- |
| `node scripts/sdd.mjs *` | every spec CLI command |
| `node scripts/design.mjs` | unpacking the design boards into `.design/` after `docs/design.html` changed |
| `npm run lint:files -- *`, `npm run format:files -- *`, `npm run format:files:fix -- *` | Task check |
| `npm run typecheck`, `npm run test:related -- *`, `npm run test:files -- *` | End check, Tests |
| `npm run gate`, `npm run build`, `npm run test:e2e` | GATE row, end-to-end tests |
| `git grep --untracked *`, `git ls-files --cached --others *` | ADR Check commands |

Keep the list minimal; everything else should prompt.

#!/usr/bin/env node
// SDD spec CLI. Contract and command catalogue: docs/sdd/08-tooling.md.
// Tools report facts; skills decide. A command prints what the files say, or makes the one change it names.
// Exit codes: 0 = the command ran (a finding is output, not a failure); 2 = it could not run, nothing was written.

import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { userInfo } from "node:os";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// ---------------------------------------------------------------------------------------------------------------------
// Project configuration
// ---------------------------------------------------------------------------------------------------------------------

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SPECS_DIR = "docs/specs";
const ADR_DIR = "docs/adr";
const TEMPLATE_DIR = join(SPECS_DIR, "_template");
const TICKET_FIELD = "ticket";
const CODE_EXTENSIONS = [
  ".ts",
  ".tsx",
  ".mts",
  ".cts",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
];

const FILES = {
  spec: "spec.md",
  tasks: "tasks.md",
  audit: "audit.md",
  handoff: "to-tests-handoff.md",
};
const FRONT_MATTER_FILES = ["spec", "tasks", "audit"];
const DATE_FIELDS = ["created", "approved", "last_run"];

const SPEC_STATUSES = [
  "Draft",
  "Approved",
  "In progress",
  "Blocked",
  "Verification",
  "Done",
  "Abandoned",
];
const TASK_STATUSES = ["todo", "in progress", "blocked", "done", "dropped"];
const VERIFICATION_STATUSES = ["pending", "pass", "fail"];
const CHECK_TYPES = ["auto", "manual"];

const ITEM_SECTIONS = {
  R: "Requirements",
  AC: "Acceptance criteria",
  P: "Prerequisites",
  Q: "Open questions",
};
const TABLES = {
  tasks: { file: "tasks", section: "Tasks", statuses: TASK_STATUSES },
  verification: {
    file: "tasks",
    section: "Verification",
    statuses: VERIFICATION_STATUSES,
  },
  runs: { file: "audit", section: "Runs" },
  findings: { file: "audit", section: "Findings" },
};

const CELL_CUT = 70;
const DIFF_PAGE = 300;
const DIFF_CONTEXT = 16;

// ---------------------------------------------------------------------------------------------------------------------
// Basics
// ---------------------------------------------------------------------------------------------------------------------

class Refusal extends Error {}

function refuse(message) {
  throw new Refusal(message);
}

function print(line = "") {
  process.stdout.write(`${line}\n`);
}

// Local date (YYYY-MM-DD) and local 24-hour time (HHMMSS) of one instant.
function stamp() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return {
    date: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
    time: `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`,
  };
}

function today() {
  return stamp().date;
}

const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value);
const abs = (path) => join(ROOT, path);

/** Options are only the ones a command lists; everything else is a value, even when it starts with `-`. */
function parseArgs(args, { flags = [], values = [] } = {}) {
  const opts = {};
  const pos = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (/[\r\n]/.test(arg)) refuse("a value is always one line");
    if (flags.includes(arg)) opts[arg.slice(2)] = true;
    else if (values.includes(arg)) {
      if (i + 1 >= args.length) refuse(`${arg} needs a value`);
      opts[arg.slice(2)] = args[++i];
    } else pos.push(arg);
  }
  return { opts, pos };
}

function oneOf(value, allowed, what) {
  if (!allowed.includes(value))
    refuse(`${what} must be one of: ${allowed.join(" | ")} — got "${value}"`);
  return value;
}

function git(args, { allowFailure = false } = {}) {
  try {
    return execFileSync("git", args, {
      cwd: ROOT,
      encoding: "utf8",
      maxBuffer: 256 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    if (allowFailure)
      return typeof error.stdout === "string" ? error.stdout : "";
    refuse(
      `git ${args.join(" ")} failed: ${String(error.stderr ?? error.message).trim()}`,
    );
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// Files: lines with their endings, front matter, sections, tables, items
// ---------------------------------------------------------------------------------------------------------------------

/** Reads a file as lines that remember their own line ending, so a write changes nothing else. */
function readLines(path) {
  const raw = readFileSync(abs(path), "utf8");
  return (raw.match(/[^\n]*\n|[^\n]+$/g) ?? []).map((part) => {
    const eol = part.endsWith("\r\n")
      ? "\r\n"
      : part.endsWith("\n")
        ? "\n"
        : "";
    return { text: part.slice(0, part.length - eol.length), eol };
  });
}

function writeLines(path, lines) {
  writeFileSync(abs(path), lines.map((line) => line.text + line.eol).join(""));
}

function specDir(id) {
  if (!id) refuse("a spec id is required");
  if (id.startsWith("_"))
    refuse(
      `refused: "${id}" — folders starting with "_" (the templates) are never read or changed as a spec`,
    );
  if (id.includes("/") || id.includes("\\") || id.startsWith("."))
    refuse(`not a spec id: "${id}"`);
  const dir = join(SPECS_DIR, id);
  if (!existsSync(abs(join(dir, FILES.spec))))
    refuse(`unknown spec: "${id}" (no ${dir}/${FILES.spec})`);
  return dir;
}

function specFile(id, name) {
  return join(specDir(id), FILES[name]);
}

function frontMatter(lines) {
  const fields = [];
  if (lines[0]?.text.trim() !== "---") return { fields, end: -1 };
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].text.trim() === "---") return { fields, end: i };
    const match = /^([A-Za-z_][\w-]*):(.*)$/.exec(lines[i].text);
    if (match) fields.push({ key: match[1], value: match[2].trim(), line: i });
  }
  return { fields: [], end: -1 };
}

/** The `## ` section every line belongs to ("" before the first one); fenced code never opens a section. */
function sectionsOf(lines) {
  const sections = [];
  let current = "";
  let fenced = false;
  const { end } = frontMatter(lines);
  lines.forEach((line, i) => {
    if (i > end) {
      if (/^\s*(```|~~~)/.test(line.text)) fenced = !fenced;
      else if (!fenced && /^## /.test(line.text))
        current = line.text.slice(3).trim();
    }
    sections.push(current);
  });
  return sections;
}

const isRow = (text) => text.trimStart().startsWith("|");

/** Cells of one table row as written (untrimmed); `\|` does not split. */
function splitRow(text) {
  const inner = text.trim().replace(/^\|/, "").replace(/\|$/, "");
  const cells = [];
  let cell = "";
  for (let i = 0; i < inner.length; i++) {
    if (inner[i] === "\\" && inner[i + 1] === "|") {
      cell += "\\|";
      i++;
    } else if (inner[i] === "|") {
      cells.push(cell);
      cell = "";
    } else cell += inner[i];
  }
  cells.push(cell);
  return cells;
}

const cellsOf = (text) => splitRow(text).map((cell) => cell.trim());
const isSeparator = (text) =>
  isRow(text) && cellsOf(text).every((cell) => /^:?-+:?$/.test(cell));

/** The first table of a section: header, separator and data rows, columns found by header name. */
function findTable(lines, section) {
  const sections = sectionsOf(lines);
  const start = lines.findIndex(
    (line, i) => sections[i] === section && isRow(line.text),
  );
  if (start === -1 || !lines[start + 1] || !isSeparator(lines[start + 1].text))
    return null;
  const columns = cellsOf(lines[start].text);
  const rows = [];
  let i = start + 2;
  for (; i < lines.length && isRow(lines[i].text); i++)
    rows.push({ line: i, cells: cellsOf(lines[i].text) });
  return { columns, header: start, separator: start + 1, rows, end: i };
}

function columnIndex(table, name) {
  return table.columns.findIndex(
    (column) => column.toLowerCase() === name.toLowerCase(),
  );
}

function readTable(id, name) {
  const config = TABLES[name];
  const path = specFile(id, config.file);
  if (!existsSync(abs(path))) return { path, table: null, missingFile: true };
  return { path, table: findTable(readLines(path), config.section) };
}

/** `R#`, `AC#`, `P#`, `Q#` items of spec.md with their state, read from the template markers. */
function readItems(id, kind) {
  const lines = readLines(specFile(id, "spec"));
  const sections = sectionsOf(lines);
  const pattern = new RegExp(`^\\s*[-*]\\s+(~~)?${kind}(\\d+)(?!\\d)(.*)$`);
  const items = [];
  lines.forEach((line, i) => {
    if (sections[i] !== ITEM_SECTIONS[kind]) return;
    const match = pattern.exec(line.text);
    if (!match) return;
    const struck = Boolean(match[1]);
    const rest = match[3];
    const item = {
      id: `${kind}${match[2]}`,
      line: i + 1,
      text: rest
        .replace(/^~~/, "")
        .replace(/^\.?\s*/, "")
        .replace(/^\([^)]*\)\s*\[(auto|manual)\]\s*—?\s*/, "")
        .trim(),
    };
    if (struck) item.state = "struck";
    else if (kind === "P") {
      if (/resolved:/.test(rest) || /→\s*T\d+/.test(rest))
        item.state = "resolved";
      else if (/—\s*open\s*$/.test(rest)) item.state = "open";
      else item.state = "open (no state marker)";
    } else if (kind === "Q")
      item.state = /~~.+~~\s*→/.test(rest) ? "resolved" : "open";
    else item.state = "active";
    if (kind === "AC") {
      const refs = /^[.\s~]*\(([^)]*)\)/.exec(rest);
      item.refs = refs
        ? refs[1]
            .split(",")
            .map((ref) => ref.trim())
            .filter(Boolean)
        : [];
      item.type = /\[(auto|manual)\]/.exec(rest)?.[1] ?? "(no type)";
    }
    items.push(item);
  });
  return items;
}

const cut = (text, full) =>
  full || text.length <= CELL_CUT ? text : `${text.slice(0, CELL_CUT - 1)}…`;

// ---------------------------------------------------------------------------------------------------------------------
// Read commands
// ---------------------------------------------------------------------------------------------------------------------

function specIds() {
  if (!existsSync(abs(SPECS_DIR))) return [];
  return readdirSync(abs(SPECS_DIR), { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isDirectory() &&
        !entry.name.startsWith("_") &&
        !entry.name.startsWith("."),
    )
    .filter((entry) => existsSync(abs(join(SPECS_DIR, entry.name, FILES.spec))))
    .map((entry) => entry.name);
}

function cmdList(args) {
  const { opts, pos } = parseArgs(args, {
    flags: ["--active"],
    values: ["--ticket"],
  });
  if (pos.length) refuse(`list takes no arguments — got "${pos.join(" ")}"`);
  let specs = specIds().map((id) => {
    const field = Object.fromEntries(
      frontMatter(readLines(join(SPECS_DIR, id, FILES.spec))).fields.map(
        (f) => [f.key, f.value],
      ),
    );
    return {
      id,
      title: field.title ?? "",
      status: field.status ?? "",
      ticket: field[TICKET_FIELD] ?? "",
      owner: field.owner ?? "",
      created: field.created ?? "",
    };
  });
  if (opts.active)
    specs = specs.filter(
      (spec) => spec.status !== "Done" && spec.status !== "Abandoned",
    );
  if (opts.ticket !== undefined)
    specs = specs.filter((spec) => spec.ticket === opts.ticket);
  specs.sort(
    (a, b) => b.created.localeCompare(a.created) || b.id.localeCompare(a.id),
  );
  if (!specs.length) return print("(no specs)");
  print(`id | title | status | ${TICKET_FIELD} | owner | created`);
  for (const spec of specs)
    print(
      [
        spec.id,
        spec.title,
        spec.status,
        spec.ticket || "—",
        spec.owner || "—",
        spec.created || "—",
      ].join(" | "),
    );
}

function cmdFields(args) {
  const { pos } = parseArgs(args);
  const [id, name] = pos;
  if (pos.length !== 2) refuse("usage: fields <id> <spec|tasks|audit>");
  oneOf(name, FRONT_MATTER_FILES, "file");
  const path = specFile(id, name);
  if (!existsSync(abs(path))) return print("(no file)");
  const { fields } = frontMatter(readLines(path));
  if (!fields.length) return print("(no front matter)");
  for (const field of fields) print(`${field.key}: ${field.value}`.trimEnd());
}

function cmdItems(args) {
  const { opts, pos } = parseArgs(args, { flags: ["--open"] });
  const [id, kind] = pos;
  if (pos.length !== 2) refuse("usage: items <id> <R|AC|P|Q> [--open]");
  oneOf(kind, Object.keys(ITEM_SECTIONS), "item kind");
  if (opts.open && kind !== "P" && kind !== "Q")
    refuse("--open applies to P and Q only");
  let items = readItems(id, kind);
  if (opts.open) items = items.filter((item) => item.state.startsWith("open"));
  if (!items.length)
    return print(
      opts.open ? `(no open ${kind}# items)` : `(no ${kind}# items)`,
    );
  for (const item of items) {
    const ac =
      kind === "AC"
        ? ` | [${item.type}] | refs: ${item.refs.join(", ") || "(none)"}`
        : "";
    print(`${item.id} | ${item.state}${ac} | ${item.text}`);
  }
}

function cmdTable(args) {
  const { opts, pos } = parseArgs(args, { flags: ["--full"] });
  const [id, name] = pos;
  if (pos.length !== 2)
    refuse(`usage: table <id> <${Object.keys(TABLES).join("|")}> [--full]`);
  oneOf(name, Object.keys(TABLES), "table");
  const { table, missingFile } = readTable(id, name);
  if (missingFile) return print("(no file)");
  if (!table) return print("(no table)");
  print(table.columns.join(" | "));
  if (!table.rows.length) return print("(no rows)");
  for (const row of table.rows)
    print(row.cells.map((cell) => cut(cell, opts.full)).join(" | "));
}

const coversOf = (cell) => cell.match(/[A-Z]+\d+|P\*/g) ?? [];

function cmdTrace(args) {
  const { pos } = parseArgs(args);
  const [id] = pos;
  if (pos.length !== 1) refuse("usage: trace <id>");
  const requirements = readItems(id, "R").filter(
    (item) => item.state !== "struck",
  );
  const criteria = readItems(id, "AC").filter(
    (item) => item.state !== "struck",
  );
  const tasks = readTable(id, "tasks").table;
  const verification = readTable(id, "verification").table;

  const taskRows = (tasks?.rows ?? []).map((row) => ({
    id: row.cells[0],
    status: row.cells[columnIndex(tasks, "Status")] ?? "",
    covers: coversOf(row.cells[columnIndex(tasks, "Covers")] ?? ""),
  }));
  const checkRows = (verification?.rows ?? []).map((row) => ({
    id: row.cells[0],
    type: row.cells[columnIndex(verification, "Type")] ?? "",
    status: row.cells[columnIndex(verification, "Status")] ?? "",
  }));
  const tt = taskRows.find((row) => row.id === "TT");
  const list = (values) => values.join(", ") || "(none)";

  print("Requirements");
  if (!requirements.length) print("  (no R# items)");
  for (const r of requirements) {
    const acs = criteria
      .filter((ac) => ac.refs.includes(r.id))
      .map((ac) => ac.id);
    const covering = taskRows
      .filter((row) => row.covers.includes(r.id))
      .map((row) => row.id);
    print(`  ${r.id} — ACs: ${list(acs)} — tasks: ${list(covering)}`);
  }

  print("Acceptance criteria");
  if (!criteria.length) print("  (no AC# items)");
  for (const ac of criteria) {
    const row = checkRows.find((check) => check.id === ac.id);
    const covered =
      ac.type === "auto" ? (tt?.covers.includes(ac.id) ? "yes" : "no") : "—";
    print(
      `  ${ac.id} [${ac.type}] (${list(ac.refs)}) — Verification row: ${row ? `${row.type}, ${row.status}` : "(no row)"} — TT covers: ${covered}`,
    );
  }

  const known = new Set(criteria.map((ac) => ac.id));
  const orphans = checkRows
    .filter((check) => check.id !== "GATE" && !known.has(check.id))
    .map((check) => check.id);
  if (orphans.length)
    print(`Verification rows without an AC in spec.md: ${orphans.join(", ")}`);

  print("Fixed rows");
  print(
    `  TT — ${tt ? `${tt.status} — Covers: ${list(tt.covers)}` : "(no row)"}`,
  );
  const gate = checkRows.find((check) => check.id === "GATE");
  print(`  GATE — ${gate ? gate.status : "(no row)"}`);
}

function cmdFind(args) {
  const { opts, pos } = parseArgs(args, { values: ["--in"] });
  const [id, text] = pos;
  if (pos.length !== 2 || !text)
    refuse("usage: find <id> <text> [--in spec|tasks|audit|handoff]");
  const dir = specDir(id);
  const names = opts.in
    ? [FILES[oneOf(opts.in, Object.keys(FILES), "--in")]]
    : readdirSync(abs(dir))
        .filter((name) => name.endsWith(".md"))
        .sort();
  let hits = 0;
  for (const name of names) {
    const path = join(dir, name);
    if (!existsSync(abs(path))) continue;
    readLines(path).forEach((line, i) => {
      if (!line.text.includes(text)) return;
      hits++;
      print(`${name}:${i + 1}: ${line.text.trim()}`);
    });
  }
  if (!hits) print("(no matches)");
}

function cmdAdrs(args) {
  const { pos } = parseArgs(args);
  for (const wanted of pos)
    if (!/^ADR-\d{4}$/.test(wanted))
      refuse(`not an ADR id: "${wanted}" (expected ADR-NNNN)`);
  if (!existsSync(abs(ADR_DIR))) refuse(`no ${ADR_DIR}/ directory`);

  const adrs = new Map();
  for (const name of readdirSync(abs(ADR_DIR))
    .filter((file) => /^\d{4}-.+\.md$/.test(file))
    .sort()) {
    const field = Object.fromEntries(
      frontMatter(readLines(join(ADR_DIR, name))).fields.map((f) => [
        f.key,
        f.value,
      ]),
    );
    const id = field.id || `ADR-${name.slice(0, 4)}`;
    adrs.set(id, {
      id,
      title: field.title ?? "",
      status: field.status ?? "",
      date: field.date ?? "",
      file: join(ADR_DIR, name),
      index: "no row",
    });
  }

  const indexPath = join(ADR_DIR, "README.md");
  if (existsSync(abs(indexPath))) {
    const table = findTable(readLines(indexPath), "Index");
    for (const row of table?.rows ?? []) {
      const id = /ADR-\d{4}/.exec(
        row.cells[columnIndex(table, "ID")] ?? "",
      )?.[0];
      if (!id) continue;
      const status = (row.cells[columnIndex(table, "Status")] ?? "").replaceAll(
        "`",
        "",
      );
      if (adrs.has(id)) adrs.get(id).index = status;
      else
        adrs.set(id, {
          id,
          title: "",
          status: "",
          date: "",
          file: "no file",
          index: status,
        });
    }
  }

  const selected = pos.length
    ? pos.map(
        (id) =>
          adrs.get(id) ?? {
            id,
            title: "",
            status: "",
            date: "",
            file: "no file",
            index: "no row",
          },
      )
    : [...adrs.values()].sort((a, b) => a.id.localeCompare(b.id));
  if (!selected.length) return print("(no ADRs)");
  print("id | title | status in file | status in index | date | file");
  for (const adr of selected)
    print(
      [
        adr.id,
        adr.title || "—",
        adr.status || "—",
        adr.index,
        adr.date || "—",
        adr.file,
      ].join(" | "),
    );
}

// ---------------------------------------------------------------------------------------------------------------------
// Changed-file set
// ---------------------------------------------------------------------------------------------------------------------

function mergeBase(target) {
  if (!target) refuse("a target ref is required, e.g. origin/main");
  const check = (ref) => {
    try {
      execFileSync(
        "git",
        ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`],
        { cwd: ROOT, stdio: "ignore" },
      );
      return true;
    } catch {
      return false;
    }
  };
  if (!check("HEAD"))
    refuse(
      "the current branch has no commits yet — the changed-file set needs a commit to compare with",
    );
  if (!check(target)) refuse(`unknown git ref: "${target}"`);
  return git(["merge-base", target, "HEAD"]).trim();
}

/** Everything the branch changed against the target: committed, uncommitted and untracked. */
function changedSet(target) {
  const base = mergeBase(target);
  const entries = new Map();

  const tracked = git(["diff", "--name-status", "-M", "-z", base])
    .split("\0")
    .filter(Boolean);
  for (let i = 0; i < tracked.length; i++) {
    const code = tracked[i][0];
    if (code === "R" || code === "C") {
      const from = tracked[++i];
      const path = tracked[++i];
      entries.set(path, { path, status: code, from });
    } else {
      const path = tracked[++i];
      entries.set(path, { path, status: code });
    }
  }
  for (const path of git(["ls-files", "--others", "--exclude-standard", "-z"])
    .split("\0")
    .filter(Boolean))
    entries.set(path, { path, status: "?" });

  const dirty = new Set();
  const porcelain = git(["status", "--porcelain=v1", "-z", "-uall"])
    .split("\0")
    .filter(Boolean);
  for (let i = 0; i < porcelain.length; i++) {
    dirty.add(porcelain[i].slice(3));
    if (porcelain[i][0] === "R" || porcelain[i][0] === "C") i++;
  }
  for (const entry of entries.values())
    entry.uncommitted = dirty.has(entry.path);

  return {
    base,
    entries: [...entries.values()].sort((a, b) =>
      a.path < b.path ? -1 : a.path > b.path ? 1 : 0,
    ),
  };
}

const isCode = (path) => CODE_EXTENSIONS.includes(extname(path));

function cmdChanged(args) {
  const { opts, pos } = parseArgs(args, { flags: ["--code", "--status"] });
  if (pos.length !== 1) refuse("usage: changed <target> [--code] [--status]");
  const { base, entries } = changedSet(pos[0]);
  let selected = opts.code
    ? entries.filter((entry) => isCode(entry.path))
    : entries;
  if (!opts.status) selected = selected.filter((entry) => entry.status !== "D");
  if (!selected.length) return print("(no changed files)");
  if (!opts.status) return selected.forEach((entry) => print(entry.path));

  const counts = new Map();
  const numstat = git(["diff", "--numstat", "-M", "-z", base]).split("\0");
  for (let i = 0; i < numstat.length; i++) {
    const match = /^(\S+)\t(\S+)\t(.*)$/.exec(numstat[i]);
    if (!match) continue;
    let path = match[3];
    if (path === "") {
      i += 2;
      path = numstat[i];
    }
    counts.set(path, `+${match[1]} −${match[2]}`);
  }
  for (const entry of selected) {
    let count = counts.get(entry.path);
    if (!count && entry.status === "?") {
      const size = statSync(abs(entry.path)).size;
      count =
        size > 1024 * 1024
          ? "+? −0"
          : `+${readFileSync(abs(entry.path), "utf8").split("\n").length - 1} −0`;
    }
    const name = entry.from ? `${entry.from} → ${entry.path}` : entry.path;
    print(
      `${entry.status} ${name}${entry.uncommitted ? " (uncommitted)" : ""} ${count ?? ""}`.trimEnd(),
    );
  }
}

function cmdDiff(args) {
  const { opts, pos } = parseArgs(args, { values: ["--page"] });
  const [target, ...paths] = pos;
  if (!target || !paths.length)
    refuse("usage: diff <target> <path|glob> ... [--page <n>]");
  const page = opts.page === undefined ? 1 : Number(opts.page);
  if (!Number.isInteger(page) || page < 1)
    refuse(`--page must be a positive number — got "${opts.page}"`);
  const base = mergeBase(target);

  let output = git(["diff", "-U0", "-M", base, "--", ...paths]);
  for (const path of git([
    "ls-files",
    "--others",
    "--exclude-standard",
    "-z",
    "--",
    ...paths,
  ])
    .split("\0")
    .filter(Boolean)) {
    output += git(["diff", "-U0", "--no-index", "--", "/dev/null", path], {
      allowFailure: true,
    });
  }
  const lines = output.split("\n");
  if (lines.at(-1) === "") lines.pop();
  if (!lines.length) return print("(no changes in the given paths)");
  const pages = Math.ceil(lines.length / DIFF_PAGE);
  if (page > pages)
    refuse(`--page ${page} does not exist — the diff has ${pages} page(s)`);
  lines
    .slice((page - 1) * DIFF_PAGE, page * DIFF_PAGE)
    .forEach((line) => print(line));
  if (pages > 1)
    print(
      `— page ${page}/${pages}${page < pages ? ` — next: --page ${page + 1}` : ""}`,
    );
}

// ---------------------------------------------------------------------------------------------------------------------
// Lint: deviations of one spec folder from _template/ (read at runtime)
// ---------------------------------------------------------------------------------------------------------------------

const FIXED_ROWS = ["T0", "TT", "TN", "GATE"];

/** What each body line of a spec file is, by the rules of its template. */
function classify(name, lines) {
  const texts = lines.map((line) => line.text);
  const sections = sectionsOf(lines);
  const { end } = frontMatter(lines);
  const entries = [];
  let tableState = "none";
  texts.forEach((text, i) => {
    const section = sections[i];
    if (i <= end || !text.trim()) {
      if (!isRow(text)) tableState = "none";
      return;
    }
    if (!isRow(text)) tableState = "none";
    let kind;
    let rowId;
    if (/^# /.test(text)) kind = "h1";
    else if (/^## /.test(text)) kind = "h2";
    else if (/^#{3,} /.test(text)) kind = "sample";
    else if (/^> \*\*/.test(text)) kind = "link";
    else if (isRow(text)) {
      if (tableState === "none") {
        kind = "tableHeader";
        tableState = "header";
      } else if (tableState === "header" && isSeparator(text)) {
        tableState = "rows";
        return;
      } else {
        tableState = "rows";
        rowId = cellsOf(text)[0];
        if (FIXED_ROWS.includes(rowId)) kind = "fixedRow";
        else if (name === "audit" || section === "Tasks") kind = "sample";
        else kind = "row";
      }
    } else if (/^\s*[-*] /.test(text))
      kind = name === "tasks" && section === "Tasks" ? "verbatim" : "sample";
    else
      kind =
        name === "spec" && (section === "Summary" || section === "Motivation")
          ? "sample"
          : "verbatim";
    entries.push({ i, text: text.trimEnd(), section, kind, rowId });
  });
  return entries;
}

const normal = (entry) =>
  isRow(entry.text) ? cellsOf(entry.text).join(" | ") : entry.text;

/** The fragment where two lines differ, between their common start and their common end. */
function difference(expected, found) {
  let start = 0;
  while (
    start < expected.length &&
    start < found.length &&
    expected[start] === found[start]
  )
    start++;
  let tail = 0;
  while (
    tail < expected.length - start &&
    tail < found.length - start &&
    expected.at(-1 - tail) === found.at(-1 - tail)
  )
    tail++;
  const similarity =
    (start + tail) / Math.max(expected.length, found.length, 1);
  // A few characters of shared context on both sides, so the fragment can be found in the line.
  const from = Math.max(0, start - DIFF_CONTEXT);
  const fragment = (text) => {
    const to = Math.min(text.length, text.length - tail + DIFF_CONTEXT);
    return `${from > 0 ? "…" : ""}${text.slice(from, to)}${to < text.length ? "…" : ""}`;
  };
  return { similarity, expected: fragment(expected), found: fragment(found) };
}

function lintFrontMatter(id, template, current, report) {
  const expected = frontMatter(template).fields;
  const { fields, end } = frontMatter(current);
  if (end === -1) return report(1, "no front matter");
  const value = Object.fromEntries(fields.map((field) => [field.key, field]));
  for (const field of expected)
    if (!value[field.key])
      report(1, `front matter: field "${field.key}" is missing`);
  for (const field of fields) {
    const line = field.line + 1;
    const model = expected.find((candidate) => candidate.key === field.key);
    if (!model) {
      report(line, `front matter: unknown field "${field.key}"`);
      continue;
    }
    if (DATE_FIELDS.includes(field.key)) {
      if (
        field.key === "created"
          ? !isDate(field.value)
          : field.value !== "" && !isDate(field.value)
      )
        report(
          line,
          `front matter: "${field.key}" is not a YYYY-MM-DD date — found "${field.value}"`,
        );
    } else if (field.key === "id") {
      if (field.value !== id)
        report(
          line,
          `front matter: "id" must equal the folder name "${id}" — found "${field.value}"`,
        );
    } else if (field.key === "status") {
      if (!SPEC_STATUSES.includes(field.value))
        report(
          line,
          `front matter: "status" is not a status token — found "${field.value}"`,
        );
    } else if (field.key === "spec") {
      if (field.value !== model.value)
        report(
          line,
          `front matter: "spec" must be "${model.value}" — found "${field.value}"`,
        );
    } else if (/[<>]/.test(model.value) && field.value === model.value) {
      report(
        line,
        `front matter: "${field.key}" still holds the template placeholder "${field.value}"`,
      );
    }
  }
}

function lintStructure(id, name, tpl, cur, report) {
  // Header link line.
  const link = tpl.find((entry) => entry.kind === "link");
  if (link) {
    const found = cur.filter((entry) => entry.kind === "link");
    if (!found.some((entry) => entry.text === link.text)) {
      if (found.length) {
        const diff = difference(link.text, found[0].text);
        report(
          found[0].i + 1,
          `header link line differs from the template — expected "${diff.expected}", found "${diff.found}"`,
        );
      } else report(1, `header link line is missing: ${link.text}`);
    }
  }

  // H1.
  const h1 = cur.find((entry) => entry.kind === "h1");
  const modelH1 = tpl.find((entry) => entry.kind === "h1")?.text ?? "";
  if (!h1) report(1, "H1 heading is missing");
  else if (name === "spec") {
    if (h1.text === modelH1)
      report(h1.i + 1, `H1 still holds the template placeholder "${modelH1}"`);
  } else if (h1.text !== modelH1.replaceAll("<id>", id))
    report(
      h1.i + 1,
      `H1 must be "${modelH1.replaceAll("<id>", id)}" — found "${h1.text}"`,
    );

  // Section headings.
  const expected = tpl
    .filter((entry) => entry.kind === "h2")
    .map((entry) => entry.text);
  const found = cur.filter((entry) => entry.kind === "h2");
  for (const heading of expected)
    if (!found.some((entry) => entry.text === heading))
      report(1, `section heading is missing: ${heading}`);
  for (const entry of found)
    if (!expected.includes(entry.text))
      report(
        entry.i + 1,
        `section heading is not in the template: ${entry.text}`,
      );
  const order = found
    .map((entry) => entry.text)
    .filter((text) => expected.includes(text));
  const model = expected.filter((text) => order.includes(text));
  if (order.join("\n") !== model.join("\n"))
    report(
      found[0].i + 1,
      `section headings are out of order — expected: ${model.map((text) => text.slice(3)).join(", ")}`,
    );
}

function lintVerbatim(tpl, cur, report) {
  for (const model of tpl.filter(
    (entry) => entry.kind === "verbatim" || entry.kind === "tableHeader",
  )) {
    const candidates = cur.filter(
      (entry) =>
        entry.section === model.section &&
        entry.kind !== "h1" &&
        entry.kind !== "h2",
    );
    if (candidates.some((entry) => normal(entry) === normal(model))) continue;
    let best = null;
    for (const entry of candidates) {
      if (isRow(entry.text) !== isRow(model.text)) continue;
      if (
        tpl.some(
          (other) =>
            other.section === entry.section && normal(other) === normal(entry),
        )
      )
        continue;
      const diff = difference(normal(model), normal(entry));
      if (
        diff.similarity >= 0.5 &&
        (!best || diff.similarity > best.diff.similarity)
      )
        best = { entry, diff };
    }
    if (best)
      report(
        best.entry.i + 1,
        `line must stay as in the template (${model.section}) — expected "${best.diff.expected}", found "${best.diff.found}"`,
      );
    else
      report(
        1,
        `template line is missing (${model.section || "top"}): ${model.text}`,
      );
  }
}

function lintSamples(tpl, cur, report) {
  const samples = new Set(
    tpl.filter((entry) => entry.kind === "sample").map(normal),
  );
  for (const entry of cur)
    if (
      entry.kind !== "h1" &&
      entry.kind !== "h2" &&
      samples.has(normal(entry))
    )
      report(entry.i + 1, `template sample line left: ${cut(entry.text)}`);
}

function lintTables(name, template, current, report) {
  for (const config of Object.values(TABLES).filter(
    (table) => FILES[table.file] === FILES[name],
  )) {
    const table = findTable(current, config.section);
    if (!table) {
      report(1, `table is missing in section "${config.section}"`);
      continue;
    }
    const model = findTable(template, config.section);
    const status = columnIndex(table, "Status");
    const type = columnIndex(table, "Type");
    for (const row of table.rows) {
      const line = row.line + 1;
      if (row.cells.length !== table.columns.length) {
        report(
          line,
          `row ${row.cells[0]} has ${row.cells.length} cells, the table has ${table.columns.length} columns`,
        );
        continue;
      }
      if (
        config.statuses &&
        status !== -1 &&
        !config.statuses.includes(row.cells[status])
      )
        report(
          line,
          `row ${row.cells[0]}: Status is not a status token — found "${row.cells[status]}"`,
        );
      if (
        config.section === "Verification" &&
        type !== -1 &&
        !CHECK_TYPES.includes(row.cells[type])
      )
        report(
          line,
          `row ${row.cells[0]}: Type must be auto or manual — found "${row.cells[type]}"`,
        );
    }
    if (!model || name !== "tasks") continue;

    // Fixed rows: T0 and TN whole, TT by its task text, GATE by its type and evidence text.
    const fixedColumns = {
      T0: ["Task", "Files", "Covers"],
      TN: ["Task", "Files", "Covers"],
      TT: ["Task"],
      GATE: ["Type", "Evidence / how to check"],
    };
    for (const modelRow of model.rows.filter(
      (row) => fixedColumns[row.cells[0]],
    )) {
      const rowId = modelRow.cells[0];
      const row = table.rows.find((candidate) => candidate.cells[0] === rowId);
      if (!row) {
        report(table.header + 1, `fixed row ${rowId} is missing`);
        continue;
      }
      for (const column of fixedColumns[rowId]) {
        const expected = modelRow.cells[columnIndex(model, column)];
        const found = row.cells[columnIndex(table, column)];
        if (expected === undefined || found === undefined || expected === found)
          continue;
        const diff = difference(expected, found);
        report(
          row.line + 1,
          `fixed row ${rowId}, column "${column}" must stay as in the template — expected "${diff.expected}", found "${diff.found}"`,
        );
      }
    }
    const ids = table.rows.map((row) => row.cells[0]);
    if (config.section === "Tasks") {
      const files = columnIndex(table, "Files");
      const tt = table.rows.find((row) => row.cells[0] === "TT");
      const modelTt = model.rows.find((row) => row.cells[0] === "TT");
      if (tt && modelTt && tt.cells[files] === modelTt.cells[files])
        report(
          tt.line + 1,
          `row TT: Files still holds the template placeholder ${tt.cells[files]}`,
        );
      if (ids[0] !== "T0")
        report(table.header + 1, "T0 must be the first row of the Tasks table");
      if (ids.at(-2) !== "TT" || ids.at(-1) !== "TN")
        report(
          table.header + 1,
          "TT and TN must be the last two rows of the Tasks table, in this order",
        );
    }
    if (config.section === "Verification") {
      if (ids.at(-1) !== "GATE")
        report(
          table.header + 1,
          "GATE must be the last row of the Verification table",
        );
      const evidence = columnIndex(table, "Evidence / how to check");
      const modelEvidence = model.rows.find(
        (row) =>
          row.cells[0] !== "GATE" &&
          row.cells[columnIndex(model, "Type")] === "auto",
      )?.cells[columnIndex(model, "Evidence / how to check")];
      for (const row of table.rows) {
        if (
          row.cells[0] === "GATE" ||
          row.cells[type] !== "auto" ||
          row.cells[status] !== "pending" ||
          row.cells.length !== table.columns.length
        )
          continue;
        if (modelEvidence && row.cells[evidence] !== modelEvidence) {
          const diff = difference(modelEvidence, row.cells[evidence]);
          report(
            row.line + 1,
            `row ${row.cells[0]}: a pending auto row keeps the template evidence text — expected "${diff.expected}", found "${diff.found}"`,
          );
        }
      }
    }
  }
}

function cmdLint(args) {
  const { pos } = parseArgs(args);
  const [id] = pos;
  if (pos.length !== 1) refuse("usage: lint <id>");
  const dir = specDir(id);
  let total = 0;
  for (const name of FRONT_MATTER_FILES) {
    const path = join(dir, FILES[name]);
    const templatePath = join(TEMPLATE_DIR, FILES[name]);
    if (!existsSync(abs(path))) {
      if (name === "tasks") {
        total++;
        print(`${FILES[name]}: file is missing`);
      }
      continue;
    }
    if (!existsSync(abs(templatePath)))
      refuse(`template is missing: ${templatePath}`);
    const template = readLines(templatePath);
    const current = readLines(path);
    const found = [];
    const report = (line, message) => found.push({ line, message });

    lintFrontMatter(id, template, current, report);
    const tpl = classify(name, template);
    const cur = classify(name, current);
    lintStructure(id, name, tpl, cur, report);
    lintVerbatim(tpl, cur, report);
    lintSamples(tpl, cur, report);
    lintTables(name, template, current, report);
    if (name === "spec") {
      const title = frontMatter(current).fields.find(
        (field) => field.key === "title",
      );
      const h1 = cur.find((entry) => entry.kind === "h1");
      if (title && h1 && h1.text !== `# ${title.value}`)
        report(
          h1.i + 1,
          `H1 differs from the "title" field — title: "${title.value}", H1: "${h1.text.slice(2)}"`,
        );
    }

    found.sort((a, b) => a.line - b.line);
    for (const deviation of found)
      print(`${FILES[name]}:${deviation.line}: ${deviation.message}`);
    total += found.length;
  }
  print(total ? `${total} deviation(s)` : "no deviations");
}

// ---------------------------------------------------------------------------------------------------------------------
// Write commands
// ---------------------------------------------------------------------------------------------------------------------

function setFrontMatter(lines, key, value) {
  const field = frontMatter(lines).fields.find(
    (candidate) => candidate.key === key,
  );
  if (!field) return false;
  lines[field.line].text = value === "" ? `${key}:` : `${key}: ${value}`;
  return true;
}

function cmdNew(args) {
  const { opts, pos } = parseArgs(args, {
    flags: ["--dry-run"],
    values: ["--ticket", "--title", "--owner"],
  });
  const [name] = pos;
  if (pos.length !== 1)
    refuse(
      'usage: new <kebab-name> [--ticket <KEY>] [--title "<title>"] [--owner "<name>"] [--dry-run]',
    );
  if (!/^[a-z0-9]+(-[a-z0-9]+){1,3}$/.test(name))
    refuse(`the name must be 2–4 kebab-case words (a-z, 0-9) — got "${name}"`);
  for (const file of ["spec", "tasks"])
    if (!existsSync(abs(join(TEMPLATE_DIR, FILES[file]))))
      refuse(`template is missing: ${join(TEMPLATE_DIR, FILES[file])}`);

  // The id starts with the creation date and time, so the spec folders sort
  // in the order they were created.
  const { date, time } = stamp();
  let id = `${date}-${time}-${name}`;
  for (let n = 2; existsSync(abs(join(SPECS_DIR, id))); n++)
    id = `${date}-${time}-${name}-${n}`;
  const owner =
    opts.owner ??
    (git(["config", "user.name"], { allowFailure: true }).trim() ||
      userInfo().username);

  const spec = readLines(join(TEMPLATE_DIR, FILES.spec));
  setFrontMatter(spec, "id", id);
  setFrontMatter(spec, "created", date);
  setFrontMatter(spec, "owner", owner);
  setFrontMatter(spec, TICKET_FIELD, opts.ticket ?? "");
  if (opts.title !== undefined) {
    setFrontMatter(spec, "title", opts.title);
    const h1 = spec.find((line) => /^# /.test(line.text));
    if (h1) h1.text = `# ${opts.title}`;
  }
  const tasks = readLines(join(TEMPLATE_DIR, FILES.tasks));
  for (const line of tasks)
    if (/^#+ /.test(line.text)) line.text = line.text.replaceAll("<id>", id);

  const dir = join(SPECS_DIR, id);
  if (opts["dry-run"]) {
    print(`would create ${dir}/ with ${FILES.spec} and ${FILES.tasks}`);
    print(
      `id: ${id} | title: ${opts.title ?? "(template placeholder)"} | owner: ${owner} | ${TICKET_FIELD}: ${opts.ticket ?? "(empty)"}`,
    );
    return;
  }
  mkdirSync(abs(dir), { recursive: true });
  writeLines(join(dir, FILES.spec), spec);
  writeLines(join(dir, FILES.tasks), tasks);
  print(`created ${dir}/ (${FILES.spec}, ${FILES.tasks})`);
  print(`id: ${id}`);
}

function cmdAdd(args) {
  const { pos } = parseArgs(args);
  const [id, name] = pos;
  if (pos.length !== 2) refuse("usage: add <id> audit");
  oneOf(name, ["audit"], "file");
  const path = specFile(id, name);
  if (existsSync(abs(path))) refuse(`refused: ${path} already exists`);
  const templatePath = join(TEMPLATE_DIR, FILES[name]);
  if (!existsSync(abs(templatePath)))
    refuse(`template is missing: ${templatePath}`);
  const lines = readLines(templatePath);
  for (const line of lines)
    if (/^#+ /.test(line.text)) line.text = line.text.replaceAll("<id>", id);
  writeLines(path, lines);
  print(`created ${path}`);
}

function cmdSetField(args) {
  const { pos } = parseArgs(args);
  if (pos.length !== 4)
    refuse('usage: set-field <id> <spec|tasks|audit> <field> <value|today|"">');
  const [id, name, key] = pos;
  let value = pos[3].trim();
  oneOf(name, FRONT_MATTER_FILES, "file");
  const path = specFile(id, name);
  if (!existsSync(abs(path))) refuse(`no file: ${path}`);
  const templatePath = join(TEMPLATE_DIR, FILES[name]);
  const defined = existsSync(abs(templatePath))
    ? frontMatter(readLines(templatePath)).fields.map((field) => field.key)
    : [];
  if (!defined.includes(key))
    refuse(
      `"${key}" is not a front-matter field of ${FILES[name]} — the template defines: ${defined.join(", ")}`,
    );
  if (key === "id") refuse('refused: "id" is permanent');
  if (key === "status") oneOf(value, SPEC_STATUSES, "status");
  if (DATE_FIELDS.includes(key)) {
    if (value === "today") value = today();
    if (value !== "" && !isDate(value))
      refuse(`"${key}" takes YYYY-MM-DD, today or "" — got "${value}"`);
  }
  const lines = readLines(path);
  const field = frontMatter(lines).fields.find(
    (candidate) => candidate.key === key,
  );
  if (!field) refuse(`${path} has no "${key}" field — run lint ${id}`);
  if (field.value === value) return print("unchanged");
  setFrontMatter(lines, key, value);
  writeLines(path, lines);
  print(`${key}: ${field.value || '""'} → ${value || '""'}`);
}

/** Offsets of the cell separators of a row; a table is aligned when every row has the same ones. */
function pipeOffsets(text) {
  const offsets = [];
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "\\") i++;
    else if (text[i] === "|") offsets.push(i);
  }
  return offsets.join(",");
}

function cmdSetCell(args) {
  const { opts, pos } = parseArgs(args, { flags: ["--today"] });
  if (pos.length !== 5)
    refuse(
      "usage: set-cell <id> <tasks|verification> <row-id> <column> <value> [--today]",
    );
  const [id, name, rowId, column] = pos;
  let value = pos[4].trim();
  oneOf(name, ["tasks", "verification"], "table");
  if (value.includes("|")) refuse('a cell value cannot contain "|"');
  if (opts.today) value = `${value} (${today()})`;

  const config = TABLES[name];
  const path = specFile(id, config.file);
  if (!existsSync(abs(path))) refuse(`no file: ${path}`);
  const lines = readLines(path);
  const table = findTable(lines, config.section);
  if (!table) refuse(`no table in section "${config.section}" of ${path}`);
  const col = columnIndex(table, column);
  if (col === -1)
    refuse(
      `no column "${column}" — the table has: ${table.columns.join(", ")}`,
    );
  const row = table.rows.find((candidate) => candidate.cells[0] === rowId);
  if (!row)
    refuse(
      `no row "${rowId}" — the table has: ${table.rows.map((candidate) => candidate.cells[0]).join(", ")}`,
    );
  if (row.cells.length > table.columns.length)
    refuse(
      `refused: row ${rowId} has ${row.cells.length} cells, the table has ${table.columns.length} columns`,
    );
  if (table.columns[col].toLowerCase() === "status")
    oneOf(value, config.statuses, "Status");
  if (table.columns[col].toLowerCase() === "type" && name === "verification")
    oneOf(value, CHECK_TYPES, "Type");

  const old = row.cells[col] ?? "";
  if (old === value) return print("unchanged");

  const tableLines = [
    table.header,
    table.separator,
    ...table.rows.map((candidate) => candidate.line),
  ];
  const aligned =
    new Set(tableLines.map((index) => pipeOffsets(lines[index].text))).size ===
    1;
  if (aligned) {
    const grid = tableLines.map((index) => cellsOf(lines[index].text));
    grid[tableLines.indexOf(row.line)][col] = value;
    const widths = table.columns.map((_, c) =>
      Math.max(
        3,
        ...grid
          .filter((_, r) => r !== 1)
          .map((cells) => (cells[c] ?? "").length),
      ),
    );
    tableLines.forEach((index, r) => {
      const cells = widths.map((width, c) =>
        r === 1 ? "-".repeat(width) : (grid[r][c] ?? "").padEnd(width),
      );
      lines[index].text = `| ${cells.join(" | ")} |`;
    });
  } else {
    const raw = splitRow(lines[row.line].text);
    while (raw.length <= col) raw.push(" ");
    raw[col] = ` ${value} `.padEnd(raw[col].length);
    lines[row.line].text = `|${raw.join("|")}|`;
  }
  writeLines(path, lines);
  print(`${rowId} ${table.columns[col]}: ${old || '""'} → ${value || '""'}`);
}

// ---------------------------------------------------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------------------------------------------------

const COMMANDS = {
  list: {
    run: cmdList,
    usage: "list [--active] [--ticket <KEY>]",
    help: "Every spec folder with id, title, status, ticket, owner and created from the spec.md front matter, newest first.\n--active: only a status that is not Done/Abandoned. --ticket: only specs with that key.",
  },
  fields: {
    run: cmdFields,
    usage: "fields <id> <spec|tasks|audit>",
    help: 'The front matter of one spec file as "key: value" lines, values as written. "(no file)" when the file does not exist.',
  },
  items: {
    run: cmdItems,
    usage: "items <id> <R|AC|P|Q> [--open]",
    help: "The R#, AC#, P# or Q# items of spec.md with their state: struck, open/resolved (P#, Q#) or active; AC refs and type; the first line of text.\n--open: only open P#/Q#.",
  },
  table: {
    run: cmdTable,
    usage: "table <id> <tasks|verification|runs|findings> [--full]",
    help: "One spec table as rows: tasks and verification (tasks.md), runs and findings (audit.md). Long cells are cut unless --full.",
  },
  trace: {
    run: cmdTrace,
    usage: "trace <id>",
    help: "The links between R#, AC#, tasks and Verification rows as written, then the TT and GATE rows. Struck items are left out. Facts only — no verdicts.",
  },
  find: {
    run: cmdFind,
    usage: "find <id> <text> [--in spec|tasks|audit|handoff]",
    help: "Lines of one spec folder that contain <text> (case-sensitive), with file and line number.",
  },
  adrs: {
    run: cmdAdrs,
    usage: "adrs [ADR-NNNN ...]",
    help: `ADRs from ${ADR_DIR}/: id, title, status in the file, status in the index, date, file — all or the ids given.\nA file without an index row shows "no row", an index row without a file shows "no file".`,
  },
  changed: {
    run: cmdChanged,
    usage: "changed <target> [--code] [--status]",
    help: `The changed-file set: every path the branch changed against <target> (from the merge base, committed work included), plus uncommitted and untracked files, deleted files left out, one per line, sorted.\n--code: only source files (${CODE_EXTENSIONS.join(" ")}). --status: per path its status (A, M, R old → new, D, ?), an uncommitted marker and +added −removed. Read-only.`,
  },
  diff: {
    run: cmdDiff,
    usage: "diff <target> <path|glob> ... [--page <n>]",
    help: `The zero-context hunks of the changed files matching the paths — the merge base against the working tree. Long diffs come in pages of ${DIFF_PAGE} lines. Read-only.`,
  },
  lint: {
    run: cmdLint,
    usage: "lint <id>",
    help: `Format deviations of one spec folder from ${TEMPLATE_DIR}/: front matter, header link line, section headings, template text that must stay verbatim, fixed rows, sample lines left, Status cells that are not status tokens.`,
  },
  new: {
    run: cmdNew,
    usage:
      'new <kebab-name> [--ticket <KEY>] [--title "<title>"] [--owner "<name>"] [--dry-run]',
    help: `Creates ${SPECS_DIR}/<today>-<kebab-name>/ (2–4 kebab words; -2, -3 when taken) with spec.md and tasks.md copied from the template, front matter and headings filled. Never creates audit.md.`,
  },
  add: {
    run: cmdAdd,
    usage: "add <id> audit",
    help: "Copies the audit.md template into an existing spec folder. Refuses when the file exists.",
  },
  "set-field": {
    run: cmdSetField,
    usage: 'set-field <id> <spec|tasks|audit> <field> <value|today|"">',
    help: `Sets one front-matter field the file's template defines ("id" is refused). "status" must be a status token (${SPEC_STATUSES.join(" | ")}); date fields take YYYY-MM-DD, today or "". Prints "old → new" or "unchanged".`,
  },
  "set-cell": {
    run: cmdSetCell,
    usage:
      "set-cell <id> <tasks|verification> <row-id> <column> <value> [--today]",
    help: `Sets one cell of the Tasks or Verification table in tasks.md: the row by its first column (T3, TT, AC2, GATE), the column by its header. A Status value must be a status token (tasks: ${TASK_STATUSES.join(" | ")}; verification: ${VERIFICATION_STATUSES.join(" | ")}). --today appends " (YYYY-MM-DD)". Prints "old → new" or "unchanged".`,
  },
};

function main(argv) {
  const [command, ...args] = argv;
  if (
    !command ||
    command === "--help" ||
    command === "-h" ||
    command === "help"
  ) {
    print(
      "SDD spec CLI — node scripts/sdd.mjs <command> [--help]. Contract: docs/sdd/08-tooling.md\n",
    );
    for (const entry of Object.values(COMMANDS)) print(`  ${entry.usage}`);
    return;
  }
  const entry = COMMANDS[command];
  if (!entry)
    refuse(`unknown command "${command}" — run node scripts/sdd.mjs --help`);
  if (args.includes("--help")) return print(`${entry.usage}\n\n${entry.help}`);
  entry.run(args);
}

try {
  main(process.argv.slice(2));
} catch (error) {
  if (!(error instanceof Refusal)) throw error;
  process.stderr.write(`sdd: ${error.message}\n`);
  process.exitCode = 2;
}

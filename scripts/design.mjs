#!/usr/bin/env node
// Unpacks the design boards of docs/design.html into .design/ so they can be read as text.
// docs/design.html is a self-contained export: every board is stored gzip-compressed inside it
// and cannot be read or searched as it is. .design/ is committed; run this after the design changed.
// How the process uses the design: docs/sdd/README.md → Design.
// Exit codes: 0 = the boards were written; 2 = it could not run, nothing was written.

import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = "docs/design.html";
const OUT_DIR = ".design";

class Refusal extends Error {}

function refuse(message) {
  throw new Refusal(message);
}

// One <script type="__bundler/<name>"> block of a bundle, parsed as JSON.
function block(html, name, where) {
  const match = html.match(
    new RegExp(
      `<script type="__bundler/${name}">\\s*([\\s\\S]*?)\\s*</script>`,
    ),
  );
  if (!match)
    refuse(
      `${where}: no "__bundler/${name}" block — not the expected export format`,
    );
  try {
    return JSON.parse(match[1]);
  } catch {
    return refuse(`${where}: the "__bundler/${name}" block is not valid JSON`);
  }
}

function resource(manifest, id, where) {
  const entry = manifest[id];
  if (!entry) refuse(`${where}: resource ${id} is missing from the manifest`);
  const bytes = Buffer.from(entry.data, "base64");
  return (entry.compressed ? gunzipSync(bytes) : bytes).toString("utf8");
}

// The export escapes a few names so that an HTML parser keeps them: <sc-raw-td> is <td>,
// sc-camel-view-box is viewBox. Undo that and put every tag on its own line.
function readable(markup) {
  return markup
    .replace(/(<\/?)sc-raw-([a-z]+)/g, "$1$2")
    .replace(/\bsc-camel-([a-z-]+)=/g, (_, name) => {
      const camel = name.replace(/-([a-z])/g, (__, c) => c.toUpperCase());
      return `${camel}=`;
    })
    .replace(/></g, ">\n<");
}

function main() {
  const source = join(ROOT, SOURCE);
  if (!existsSync(source)) refuse(`${SOURCE} does not exist`);
  const html = readFileSync(source, "utf8");
  const manifest = block(html, "manifest", SOURCE);
  const page = block(html, "template", SOURCE);

  const frames = [
    ...page.matchAll(
      /<h2>([^<]*)<\/h2><iframe src="about:blank#([^"]+)"[^>]*\bwidth="(\d+)" height="(\d+)"/g,
    ),
  ];
  if (!frames.length) refuse(`${SOURCE}: no boards found`);

  const boards = frames.map(([, title, id, width, height], index) => {
    const where = `${SOURCE}, board ${index + 1}`;
    const bundle = resource(manifest, id, where);
    return {
      file: join(OUT_DIR, `board-${index + 1}.html`),
      title: title.replace(/^\d+\s*·\s*/, ""),
      size: `${width}×${height}`,
      markup: readable(block(bundle, "template", where)),
    };
  });

  const out = join(ROOT, OUT_DIR);
  mkdirSync(out, { recursive: true });
  for (const name of readdirSync(out))
    if (/^board-\d+\.html$/.test(name)) rmSync(join(out, name));
  for (const board of boards)
    writeFileSync(join(ROOT, board.file), board.markup);

  process.stdout.write("board | title | size | file\n");
  boards.forEach((board, index) =>
    process.stdout.write(
      `${index + 1} | ${board.title} | ${board.size} | ${board.file}\n`,
    ),
  );
}

try {
  main();
} catch (error) {
  if (!(error instanceof Refusal)) throw error;
  process.stderr.write(`design: ${error.message}\n`);
  process.exitCode = 2;
}

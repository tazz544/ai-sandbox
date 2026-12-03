#!/usr/bin/env node
/**
 * Demo helper: resolve open P#/Q# by adopting each line's Proposal (or defaults).
 * Usage: node scripts/resolve-open-items.mjs <spec-id> [--date YYYY-MM-DD]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const date = process.argv.includes("--date")
  ? process.argv[process.argv.indexOf("--date") + 1]
  : "2026-12-01";
const id = process.argv[2];
if (!id) {
  console.error("usage: resolve-open-items.mjs <spec-id> [--date YYYY-MM-DD]");
  process.exit(2);
}

const path = join(ROOT, "docs/specs", id, "spec.md");
let text = readFileSync(path, "utf8");

function resolveItem(line, kind) {
  const m = line.match(new RegExp(`^- (${kind}\\d+)\\.\\s*(.+)$`));
  if (!m) return line;
  const [, label, rest] = m;
  if (/~~.+~~\s*→/.test(rest)) return line;

  if (kind === "Q") {
    let pStart = rest.indexOf("Proposal:");
    if (pStart === -1) pStart = rest.indexOf("proposal:");
    if (pStart === -1) {
      const paren = rest.match(/\s*\(proposal[^)]*\)/i);
      if (paren) {
        pStart = paren.index;
      } else if (/Proposals?:/i.test(rest)) {
        pStart = rest.search(/Proposals?:/i);
      } else if (/;\s*proposal\s*—/i.test(rest)) {
        pStart = rest.search(/;\s*proposal\s*—/i);
      } else {
        return line;
      }
    }
    const question = rest.slice(0, pStart).trim().replace(/\s+$/, "");
    let answer = rest
      .slice(pStart)
      .replace(/^Proposal:\s*/i, "")
      .replace(/^Proposals?:\s*/i, "")
      .replace(/^\(proposal[^)]*\)\??\s*/i, "")
      .replace(/^;\s*proposal\s*—\s*/i, "")
      .trim();
    const semi = answer.indexOf("; ");
    if (semi > 0 && answer.length > 120) answer = answer.slice(0, semi);
    const altIdx = answer.search(/\.\s+Alternative/);
    if (altIdx > 0) answer = answer.slice(0, altIdx);
    const optIdx = answer.search(/\s+Options:/);
    if (optIdx > 0) answer = answer.slice(0, optIdx);
    if (answer.length > 200) answer = answer.slice(0, 197) + "…";
    return `- ${label}. ~~${question}~~ → ${answer} (${date})`;
  }

  if (kind === "P") {
    if (/ADR-(\d{4}) proposed/.test(rest)) {
      const adr = rest.match(/ADR-(\d{4})/)[0];
      return `- ${label}. resolved: accepted ${adr} (${date})`;
    }
    if (/^missing:/i.test(rest) || /^missing /i.test(rest)) {
      return `- ${label}. resolved: prerequisite delivered in implementation order before this spec (${date})`;
    }
    if (/decision needed:/i.test(rest)) {
      const prop = rest.match(/Proposal:\s*([^;]+)/i);
      const short = prop
        ? prop[1].trim()
        : "follows the resolved answer in the cited spec";
      return `- ${label}. resolved: ${short} (${date})`;
    }
    if (/follow the area rule/i.test(rest) || /Proposal:/i.test(rest)) {
      const prop = rest.match(/Proposal:\s*([^;]+)/i);
      const q = rest.match(/Proposal:\s*(.+)$/is);
      const short =
        (q && q[1].length < 180 ? q[1] : prop?.[1])?.trim() ??
        "proposal adopted";
      return `- ${label}. resolved: ${short} (${date})`;
    }
    return `- ${label}. resolved: resolved for demo (${date})`;
  }
  return line;
}

text = text
  .split("\n")
  .map((line) => {
    if (/^- Q\d+\./.test(line)) return resolveItem(line, "Q");
    if (/^- P\d+\./.test(line)) return resolveItem(line, "P");
    return line;
  })
  .join("\n");

writeFileSync(path, text);
console.log(`Resolved open items in ${id}`);

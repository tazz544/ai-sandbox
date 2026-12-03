#!/usr/bin/env node
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const specsDir = join(ROOT, "docs/specs");

for (const dir of readdirSync(specsDir)) {
  const path = join(specsDir, dir, "spec.md");
  try {
    let text = readFileSync(path, "utf8");
    const next = text.replace(
      /^- (P\d+)\. ~~.+?~~ → (.+?) \(2026-12-01\)\s*$/gm,
      "- $1. resolved: $2 (2026-12-01)",
    );
    if (next !== text) {
      writeFileSync(path, next);
      console.log("Fixed P# in", dir);
    }
  } catch {
    /* skip */
  }
}

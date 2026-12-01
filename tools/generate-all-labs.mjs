#!/usr/bin/env node
/**
 * Generador masivo de laboratorios CCNA para NetworkStudio
 * Escribe lab.json, guide.md y solution.md para los 25 laboratorios restantes.
 */

import fs from "node:fs";
import path from "node:path";
import { labsBatch1 } from "./data/labs-batch1.mjs";
import { labsBatch2 } from "./data/labs-batch2.mjs";
import { labsBatch3 } from "./data/labs-batch3.mjs";

const LABS_DIR = path.resolve(process.cwd(), "content/ccna/labs");
if (!fs.existsSync(LABS_DIR)) {
  fs.mkdirSync(LABS_DIR, { recursive: true });
}

const allNewLabs = [...labsBatch1, ...labsBatch2, ...labsBatch3];

console.log(`[*] Generando ${allNewLabs.length} laboratorios CCNA...`);

for (const lab of allNewLabs) {
  const labDir = path.join(LABS_DIR, lab.slug);
  if (!fs.existsSync(labDir)) {
    fs.mkdirSync(labDir, { recursive: true });
  }

  const { guide, solution, ...meta } = lab;

  // 1. lab.json
  const labJsonContent = {
    ...meta,
    guide: "guide.md",
    solution: "solution.md",
  };
  fs.writeFileSync(
    path.join(labDir, "lab.json"),
    JSON.stringify(labJsonContent, null, 2),
    "utf8"
  );

  // 2. guide.md
  fs.writeFileSync(path.join(labDir, "guide.md"), guide.trim() + "\n", "utf8");

  // 3. solution.md
  fs.writeFileSync(path.join(labDir, "solution.md"), solution.trim() + "\n", "utf8");

  console.log(`  [✓] ${lab.slug} (Orden ${lab.order})`);
}

console.log("[+] Generación de laboratorios completada.");

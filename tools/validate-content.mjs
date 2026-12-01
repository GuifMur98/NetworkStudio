#!/usr/bin/env node
/**
 * Validador de contenido NetworkStudio.
 * Uso: node tools/validate-content.mjs
 */
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const ROOT = path.resolve(process.cwd(), "content/ccna");
const MODULES = path.join(ROOT, "modules");
const LABS = path.join(ROOT, "labs");
const TEMPLATES = new Set([
  "vios-l3",
  "vios-l2",
  "asav",
  "vwlc",
  "vpcs",
  "fortigate",
  "noble-linux",
  "linux"
]);
const errors = [];
const warnings = [];

function fail(msg) {
  errors.push(msg);
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (e) {
    fail(`${file}: JSON inválido (${e.message})`);
    return null;
  }
}

function parseFrontmatter(raw) {
  try {
    const parsed = matter(raw);
    return { data: parsed.data, body: parsed.content };
  } catch (e) {
    fail(`Error al procesar frontmatter YAML: ${e.message}`);
    return null;
  }
}

const moduleDirs = fs.existsSync(MODULES)
  ? fs.readdirSync(MODULES).filter((d) => fs.statSync(path.join(MODULES, d)).isDirectory())
  : [];

const moduleSlugs = new Set();
const lessons = [];
const labRefs = new Set();

for (const dir of moduleDirs) {
  const file = path.join(MODULES, dir, "module.json");
  if (!fs.existsSync(file)) {
    fail(`Falta ${file}`);
    continue;
  }
  const mod = readJson(file);
  if (!mod) continue;
  for (const key of ["slug", "order", "title", "domain", "weight", "description"]) {
    if (mod[key] === undefined || mod[key] === "") fail(`${file}: falta "${key}"`);
  }
  if (mod.slug !== dir) fail(`${file}: slug "${mod.slug}" no coincide con carpeta "${dir}"`);
  moduleSlugs.add(mod.slug);

  const files = fs.readdirSync(path.join(MODULES, dir)).filter((f) => f.endsWith(".md"));
  if (files.length === 0) {
    warnings.push(`${dir}: no tiene lecciones aún`);
    continue;
  }
  for (const f of files) {
    const full = path.join(MODULES, dir, f);
    const raw = fs.readFileSync(full, "utf8");
    const parsed = parseFrontmatter(raw);
    if (!parsed) {
      fail(`${full}: frontmatter inválido`);
      continue;
    }
    const { data, body } = parsed;
    const slug = f.replace(/^\d+-/, "").replace(/\.md$/, "");
    if (!data.title) fail(`${full}: falta title`);
    if (data.order === undefined) fail(`${full}: falta order`);
    if (!data.duration) fail(`${full}: falta duration`);
    if (!Array.isArray(data.objectives) || data.objectives.length < 2)
      fail(`${full}: objectives debe tener al menos 2`);
    if (!Array.isArray(data.examTopics) || data.examTopics.length === 0)
      fail(`${full}: examTopics vacío`);
    if (!Array.isArray(data.quiz) || data.quiz.length !== 4)
      fail(`${full}: quiz debe tener exactamente 4 preguntas (tiene ${data.quiz?.length ?? 0})`);
    for (const [i, q] of (data.quiz || []).entries()) {
      if (!q.q) fail(`${full}: pregunta ${i + 1} sin enunciado`);
      if (!Array.isArray(q.options) || q.options.length !== 4)
        fail(`${full}: pregunta ${i + 1} debe tener 4 opciones`);
      if (typeof q.answer !== "number" || q.answer < 0 || q.answer > 3)
        fail(`${full}: pregunta ${i + 1} answer inválido`);
      if (!q.explain) fail(`${full}: pregunta ${i + 1} sin explain`);
    }
    if (body.trim().length < 2000) warnings.push(`${full}: cuerpo corto (${body.trim().length} chars)`);
    // Case-sensitive check for TODO / placeholder so Spanish "todo" is not flagged
    if (/\bTODO\b|Lorem ipsum|\[pendiente\]/g.test(body)) fail(`${full}: contiene placeholder`);
    if (data.lab) labRefs.add(data.lab);
    lessons.push({ module: dir, slug, data });
  }
}

const labDirs = fs.existsSync(LABS)
  ? fs.readdirSync(LABS).filter((d) => fs.statSync(path.join(LABS, d)).isDirectory())
  : [];

const labSlugs = new Set();
for (const dir of labDirs) {
  const file = path.join(LABS, dir, "lab.json");
  if (!fs.existsSync(file)) {
    fail(`Falta ${file}`);
    continue;
  }
  const lab = readJson(file);
  if (!lab) continue;
  for (const key of ["slug", "order", "module", "title", "level", "duration", "summary", "devices", "links", "addressing", "tasks", "checks"]) {
    if (lab[key] === undefined) fail(`${file}: falta "${key}"`);
  }
  if (lab.slug !== dir) fail(`${file}: slug no coincide con carpeta`);
  if (!moduleSlugs.has(lab.module)) fail(`${file}: module "${lab.module}" no existe`);
  if (!Array.isArray(lab.devices) || lab.devices.length < 2) fail(`${file}: devices insuficientes`);
  const names = new Set();
  for (const d of lab.devices || []) {
    if (!d.name || !d.template) fail(`${file}: device sin name/template`);
    if (names.has(d.name)) fail(`${file}: device duplicado ${d.name}`);
    names.add(d.name);
    if (!TEMPLATES.has(d.template)) fail(`${file}: template inválido ${d.template}`);
  }
  for (const l of lab.links || []) {
    if (!names.has(l.a) || !names.has(l.b)) fail(`${file}: link referencia device inexistente`);
    if (typeof l.aPort !== "number" || typeof l.bPort !== "number")
      fail(`${file}: link sin aPort/bPort numérico`);
  }
  if (!Array.isArray(lab.checks)) fail(`${file}: checks debe ser array`);
  for (const c of lab.checks || []) {
    if (!c.device || !c.command || !Array.isArray(c.contains) || typeof c.points !== "number")
      fail(`${file}: check incompleto (device, command, contains[], points)`);
    if (!names.has(c.device)) fail(`${file}: check apunta a device inexistente ${c.device}`);
  }
  if (!fs.existsSync(path.join(LABS, dir, "guide.md"))) fail(`${dir}: falta guide.md`);
  if (!fs.existsSync(path.join(LABS, dir, "solution.md"))) fail(`${dir}: falta solution.md`);
  const guide = fs.existsSync(path.join(LABS, dir, "guide.md"))
    ? fs.readFileSync(path.join(LABS, dir, "guide.md"), "utf8")
    : "";
  for (const section of ["## Objetivos", "## Topología", "## Direccionamiento", "## Tareas", "## Verificación"]) {
    if (!guide.includes(section)) fail(`${dir}/guide.md: falta sección "${section}"`);
  }
  labSlugs.add(lab.slug);
}

for (const ref of labRefs) {
  if (!labSlugs.has(ref)) warnings.push(`Lección referencia lab pendiente de crear: ${ref}`);
}

const requiredModules = ["m01-fundamentos", "m02-acceso-a-la-red", "m03-conectividad-ip", "m04-servicios-ip", "m05-seguridad", "m06-automatizacion"];
for (const m of requiredModules) {
  if (!moduleSlugs.has(m)) warnings.push(`Módulo esperado ausente: ${m}`);
}

const TRACKS_DIR = path.resolve(process.cwd(), "content/tracks");
let trackCount = 0;
let trackLabsCount = 0;
if (fs.existsSync(TRACKS_DIR)) {
  const trackDirs = fs.readdirSync(TRACKS_DIR).filter((d) => fs.statSync(path.join(TRACKS_DIR, d)).isDirectory());
  for (const td of trackDirs) {
    const tMetaPath = path.join(TRACKS_DIR, td, "track.json");
    if (!fs.existsSync(tMetaPath)) {
      fail(`Falta ${tMetaPath}`);
      continue;
    }
    const tMeta = readJson(tMetaPath);
    if (!tMeta) continue;
    trackCount++;
    const tModSlugs = new Set((tMeta.modules || []).map((m) => m.slug));
    const tLabsDir = path.join(TRACKS_DIR, td, "labs");
    const tLabs = fs.existsSync(tLabsDir)
      ? fs.readdirSync(tLabsDir).filter((d) => fs.statSync(path.join(tLabsDir, d)).isDirectory())
      : [];
    for (const ld of tLabs) {
      const f = path.join(tLabsDir, ld, "lab.json");
      if (!fs.existsSync(f)) {
        fail(`Falta ${f}`);
        continue;
      }
      const lab = readJson(f);
      if (!lab) continue;
      if (!tModSlugs.has(lab.module)) fail(`${f}: module "${lab.module}" no existe en ${td}/track.json`);
      const names = new Set((lab.devices || []).map((d) => d.name));
      for (const d of lab.devices || []) {
        if (!TEMPLATES.has(d.template)) fail(`${f}: template inválido ${d.template}`);
      }
      for (const c of lab.checks || []) {
        if (!names.has(c.device)) fail(`${f}: check apunta a device inexistente ${c.device}`);
      }
      if (!fs.existsSync(path.join(tLabsDir, ld, "guide.md"))) fail(`${td}/${ld}: falta guide.md`);
      if (!fs.existsSync(path.join(tLabsDir, ld, "solution.md"))) fail(`${td}/${ld}: falta solution.md`);
      trackLabsCount++;
    }
  }
}

console.log(`Módulos: ${moduleSlugs.size} | Lecciones: ${lessons.length} | Labs CCNA: ${labSlugs.size} | Tracks: ${trackCount} (${trackLabsCount} labs)`);
for (const w of warnings) console.log(`  warn: ${w}`);
if (errors.length) {
  console.error(`\n${errors.length} error(es):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log("✓ Contenido válido.");

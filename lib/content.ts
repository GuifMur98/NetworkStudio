import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

export interface QuizQuestion {
  q: string;
  options: string[];
  answer: number;
  explain: string;
}

export interface LessonMeta {
  title: string;
  order: number;
  duration: number;
  objectives: string[];
  examTopics: string[];
  lab?: string;
  quiz: QuizQuestion[];
}

export interface Lesson {
  slug: string;
  moduleSlug: string;
  meta: LessonMeta;
  content: string;
}

export interface LessonSummary {
  slug: string;
  title: string;
  order: number;
  duration: number;
}

export interface Module {
  slug: string;
  order: number;
  title: string;
  domain: string;
  weight: string;
  description: string;
  accent: string;
  lessons: LessonSummary[];
}

export interface LabDevice {
  name: string;
  template: string;
  x: number;
  y: number;
}

export interface LabLink {
  a: string;
  aPort: number;
  b: string;
  bPort: number;
}

export interface LabAddressing {
  device: string;
  interface: string;
  ip: string;
  gateway?: string;
}

export interface LabCheck {
  device: string;
  command: string;
  contains: string[];
  regex?: string[];
  anyOf?: string[];
  points: number;
}

export interface Lab {
  slug: string;
  order: number;
  module: string;
  title: string;
  level: string;
  duration: number;
  summary: string;
  examTopics: string[];
  free?: boolean;
  trackSlug?: string;
  credentials?: { enable?: string; line?: string; user?: string; pass?: string };
  devices: LabDevice[];
  links: LabLink[];
  addressing: LabAddressing[];
  initialConfigs?: Record<string, string>;
  tasks: string[];
  checks: LabCheck[];
  guide: string;
  solution: string;
}

export interface TrackModule {
  slug: string;
  order: number;
  title: string;
  description: string;
  lessons?: LessonSummary[];
}

export interface Track {
  slug: string;
  order: number;
  title: string;
  subtitle: string;
  badge: string;
  color: string;
  description: string;
  osNotes?: string;
  modules: TrackModule[];
  labs: Lab[];
}

export interface Manual {
  slug: string;
  order: number;
  title: string;
  category: string;
  description: string;
  readTimeMinutes: number;
  content: string;
}

function resolveContentDir(): string {
  return process.env.NETWORKSTUDIO_CONTENT_DIR
    ? path.resolve(process.env.NETWORKSTUDIO_CONTENT_DIR)
    : path.resolve(process.cwd(), "content");
}

interface ContentCacheBucket {
  contentDir: string;
  loadedAt: number;
  modules?: Module[];
  labs?: Lab[];
  tracks?: Track[];
  manuals?: Manual[];
}

const CACHE_KEY = "__networkstudio_content_cache__";
const DEV_CACHE_TTL_MS = 3000;

function getCacheBucket(): ContentCacheBucket {
  const dir = resolveContentDir();
  const g = globalThis as unknown as Record<string, ContentCacheBucket | undefined>;
  const existing = g[CACHE_KEY];
  const isProd = process.env.NODE_ENV === "production";

  if (
    existing &&
    existing.contentDir === dir &&
    (isProd || Date.now() - existing.loadedAt < DEV_CACHE_TTL_MS)
  ) {
    return existing;
  }

  const fresh: ContentCacheBucket = { contentDir: dir, loadedAt: Date.now() };
  g[CACHE_KEY] = fresh;
  return fresh;
}

export function invalidateContentCache(): void {
  const g = globalThis as unknown as Record<string, ContentCacheBucket | undefined>;
  delete g[CACHE_KEY];
}

export function getContentDir(): string {
  return resolveContentDir();
}

export function getCourseInfo() {
  const file = path.join(resolveContentDir(), "ccna", "course.json");
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function readLessonsFromDir(dirPath: string): LessonSummary[] {
  if (!fs.existsSync(dirPath)) return [];
  const lessonFiles = fs.readdirSync(dirPath).filter((f) => f.endsWith(".md"));
  const list: LessonSummary[] = [];

  for (const lf of lessonFiles) {
    const raw = fs.readFileSync(path.join(dirPath, lf), "utf8");
    const { data } = matter(raw);
    const slug = lf.replace(/^\d+-/, "").replace(/\.md$/, "");
    list.push({
      slug,
      title: data.title || slug,
      order: data.order ?? 99,
      duration: data.duration ?? 30,
    });
  }

  list.sort((a, b) => a.order - b.order);
  return list;
}

function readLessonFile(dirPath: string, moduleSlug: string, lessonSlug: string): Lesson | null {
  if (!fs.existsSync(dirPath)) return null;
  const files = fs.readdirSync(dirPath).filter((f) => f.endsWith(".md"));
  const matchFile = files.find(
    (f) => f === `${lessonSlug}.md` || f.replace(/^\d+-/, "") === `${lessonSlug}.md`
  );
  if (!matchFile) return null;

  const raw = fs.readFileSync(path.join(dirPath, matchFile), "utf8");
  const parsed = matter(raw);
  return {
    slug: lessonSlug,
    moduleSlug,
    meta: parsed.data as LessonMeta,
    content: parsed.content,
  };
}

export function getAllModules(): Module[] {
  const bucket = getCacheBucket();
  if (bucket.modules) return bucket.modules;

  const modulesDir = path.join(bucket.contentDir, "ccna", "modules");
  if (!fs.existsSync(modulesDir)) return [];

  const dirs = fs
    .readdirSync(modulesDir)
    .filter((d) => fs.statSync(path.join(modulesDir, d)).isDirectory());

  const modules: Module[] = [];
  for (const dir of dirs) {
    const modFile = path.join(modulesDir, dir, "module.json");
    if (!fs.existsSync(modFile)) continue;
    const mod = JSON.parse(fs.readFileSync(modFile, "utf8"));
    modules.push({
      slug: mod.slug,
      order: mod.order,
      title: mod.title,
      domain: mod.domain,
      weight: mod.weight,
      description: mod.description,
      accent: mod.accent || "#38f0c8",
      lessons: readLessonsFromDir(path.join(modulesDir, dir)),
    });
  }

  modules.sort((a, b) => a.order - b.order);
  bucket.modules = modules;
  return modules;
}

export function getLesson(moduleSlug: string, lessonSlug: string): Lesson | null {
  const modDir = path.join(resolveContentDir(), "ccna", "modules", moduleSlug);
  return readLessonFile(modDir, moduleSlug, lessonSlug);
}

function readLabDir(labDir: string, trackSlug?: string, includeDocs = true): Lab | null {
  const labJsonPath = path.join(labDir, "lab.json");
  if (!fs.existsSync(labJsonPath)) return null;

  const labData = JSON.parse(fs.readFileSync(labJsonPath, "utf8"));
  const guidePath = path.join(labDir, "guide.md");
  const solutionPath = path.join(labDir, "solution.md");

  const guide = includeDocs && fs.existsSync(guidePath) ? fs.readFileSync(guidePath, "utf8") : "";
  const solution =
    includeDocs && fs.existsSync(solutionPath) ? fs.readFileSync(solutionPath, "utf8") : "";

  return {
    ...labData,
    trackSlug: trackSlug || labData.trackSlug,
    guide,
    solution,
  };
}

export function getAllLabs(): Lab[] {
  const bucket = getCacheBucket();
  if (bucket.labs) return bucket.labs;

  const labsDir = path.join(bucket.contentDir, "ccna", "labs");
  if (!fs.existsSync(labsDir)) return [];

  const dirs = fs
    .readdirSync(labsDir)
    .filter((d) => fs.statSync(path.join(labsDir, d)).isDirectory());

  const labs: Lab[] = [];
  for (const dir of dirs) {
    const lab = readLabDir(path.join(labsDir, dir), "ccna", true);
    if (lab) labs.push(lab);
  }

  labs.sort((a, b) => a.order - b.order);
  bucket.labs = labs;
  return labs;
}

export function getLab(slug: string): Lab | null {
  const root = resolveContentDir();
  const ccnaLab = readLabDir(path.join(root, "ccna", "labs", slug), "ccna", true);
  if (ccnaLab) return ccnaLab;

  const tracksDir = path.join(root, "tracks");
  if (fs.existsSync(tracksDir)) {
    const trackDirs = fs
      .readdirSync(tracksDir)
      .filter((d) => fs.statSync(path.join(tracksDir, d)).isDirectory());
    for (const td of trackDirs) {
      const candidate = readLabDir(path.join(tracksDir, td, "labs", slug), td, true);
      if (candidate) return candidate;
    }
  }
  return null;
}

function buildTrack(trackDir: string, trackSlug: string): Track | null {
  const metaPath = path.join(trackDir, "track.json");
  if (!fs.existsSync(metaPath)) return null;

  const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
  const labsDir = path.join(trackDir, "labs");
  const labs: Lab[] = [];

  if (fs.existsSync(labsDir)) {
    const labDirs = fs
      .readdirSync(labsDir)
      .filter((d) => fs.statSync(path.join(labsDir, d)).isDirectory());
    for (const ld of labDirs) {
      const lab = readLabDir(path.join(labsDir, ld), trackSlug, true);
      if (lab) labs.push(lab);
    }
    labs.sort((a, b) => a.order - b.order);
  }

  const lessonsRoot = path.join(trackDir, "lessons");
  const modules: TrackModule[] = (meta.modules || []).map((m: TrackModule) => ({
    ...m,
    lessons: readLessonsFromDir(path.join(lessonsRoot, m.slug)),
  }));

  return {
    slug: trackSlug,
    order: meta.order ?? 99,
    title: meta.title,
    subtitle: meta.subtitle || "",
    badge: meta.badge || "",
    color: meta.color || "#38f0c8",
    description: meta.description || "",
    osNotes: meta.osNotes,
    modules,
    labs,
  };
}

export function getAllTracks(): Track[] {
  const bucket = getCacheBucket();
  if (bucket.tracks) return bucket.tracks;

  const tracksDir = path.join(bucket.contentDir, "tracks");
  if (!fs.existsSync(tracksDir)) return [];

  const dirs = fs
    .readdirSync(tracksDir)
    .filter((d) => fs.statSync(path.join(tracksDir, d)).isDirectory());

  const tracks: Track[] = [];
  for (const dir of dirs) {
    const t = buildTrack(path.join(tracksDir, dir), dir);
    if (t) tracks.push(t);
  }
  tracks.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  bucket.tracks = tracks;
  return tracks;
}

export function getTrack(trackSlug: string): Track | null {
  const cached = getAllTracks().find((t) => t.slug === trackSlug);
  if (cached) return cached;
  return buildTrack(path.join(resolveContentDir(), "tracks", trackSlug), trackSlug);
}

export function getTrackLab(trackSlug: string, labSlug: string): Lab | null {
  return readLabDir(
    path.join(resolveContentDir(), "tracks", trackSlug, "labs", labSlug),
    trackSlug,
    true
  );
}

export function getTrackLesson(
  trackSlug: string,
  moduleSlug: string,
  lessonSlug: string
): Lesson | null {
  const dir = path.join(resolveContentDir(), "tracks", trackSlug, "lessons", moduleSlug);
  return readLessonFile(dir, moduleSlug, lessonSlug);
}

export function getAllManuals(): Manual[] {
  const bucket = getCacheBucket();
  if (bucket.manuals) return bucket.manuals;

  const manualsDir = path.join(bucket.contentDir, "manuals");
  if (!fs.existsSync(manualsDir)) return [];

  const files = fs.readdirSync(manualsDir).filter((f) => f.endsWith(".md"));
  const manuals: Manual[] = [];

  for (const f of files) {
    const raw = fs.readFileSync(path.join(manualsDir, f), "utf8");
    const parsed = matter(raw);
    const slug = f.replace(/\.md$/, "");
    manuals.push({
      slug,
      order: parsed.data.order ?? 99,
      title: parsed.data.title || slug,
      category: parsed.data.category || "General",
      description: parsed.data.description || "",
      readTimeMinutes: parsed.data.readTimeMinutes || 20,
      content: parsed.content,
    });
  }

  manuals.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
  bucket.manuals = manuals;
  return manuals;
}

export function getManual(slug: string): Manual | null {
  const cached = getAllManuals().find((m) => m.slug === slug);
  if (cached) return cached;
  const file = path.join(resolveContentDir(), "manuals", `${slug}.md`);
  if (!fs.existsSync(file)) return null;
  const raw = fs.readFileSync(file, "utf8");
  const parsed = matter(raw);
  return {
    slug,
    order: parsed.data.order ?? 99,
    title: parsed.data.title || slug,
    category: parsed.data.category || "General",
    description: parsed.data.description || "",
    readTimeMinutes: parsed.data.readTimeMinutes || 20,
    content: parsed.content,
  };
}

export function getPlatformTotals() {
  const modules = getAllModules();
  const ccnaLabs = getAllLabs();
  const tracks = getAllTracks();
  const manuals = getAllManuals();

  const ccnaLessons = modules.reduce((acc, m) => acc + m.lessons.length, 0);
  const trackLessons = tracks.reduce(
    (acc, t) => acc + t.modules.reduce((mAcc, m) => mAcc + (m.lessons?.length || 0), 0),
    0
  );
  const trackLabs = tracks.reduce((acc, t) => acc + t.labs.length, 0);

  return {
    ccnaLessons,
    ccnaLabs: ccnaLabs.length,
    trackLessons,
    trackLabs,
    totalLessons: ccnaLessons + trackLessons,
    totalLabs: ccnaLabs.length + trackLabs,
    totalManuals: manuals.length,
  };
}

export function getCCNAExam(): any {
  const examFile = path.join(resolveContentDir(), "exams", "ccna-practice.json");
  if (!fs.existsSync(examFile)) return null;
  return JSON.parse(fs.readFileSync(examFile, "utf8"));
}

export function getTrackExams(): Record<string, any> {
  const file = path.join(resolveContentDir(), "exams", "tracks-practice.json");
  if (!fs.existsSync(file)) return {};
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

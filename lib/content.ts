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

export interface Module {
  slug: string;
  order: number;
  title: string;
  domain: string;
  weight: string;
  description: string;
  accent: string;
  lessons: { slug: string; title: string; order: number; duration: number }[];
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

const CONTENT_DIR = process.env.NETWORKSTUDIO_CONTENT_DIR
  ? path.resolve(process.env.NETWORKSTUDIO_CONTENT_DIR)
  : path.resolve(process.cwd(), "content");
const CCNA_DIR = path.join(CONTENT_DIR, "ccna");
const TRACKS_DIR = path.join(CONTENT_DIR, "tracks");

export function getContentDir(): string {
  return CONTENT_DIR;
}

export function getCourseInfo() {
  const file = path.join(CCNA_DIR, "course.json");
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

export function getAllModules(): Module[] {
  const modulesDir = path.join(CCNA_DIR, "modules");
  if (!fs.existsSync(modulesDir)) return [];

  const dirs = fs.readdirSync(modulesDir).filter((d) => {
    return fs.statSync(path.join(modulesDir, d)).isDirectory();
  });

  const modules: Module[] = [];

  for (const dir of dirs) {
    const modFile = path.join(modulesDir, dir, "module.json");
    if (!fs.existsSync(modFile)) continue;
    const mod = JSON.parse(fs.readFileSync(modFile, "utf8"));

    const lessonFiles = fs
      .readdirSync(path.join(modulesDir, dir))
      .filter((f) => f.endsWith(".md"));

    const lessonsList: { slug: string; title: string; order: number; duration: number }[] = [];

    for (const lf of lessonFiles) {
      const raw = fs.readFileSync(path.join(modulesDir, dir, lf), "utf8");
      const { data } = matter(raw);
      const slug = lf.replace(/^\d+-/, "").replace(/\.md$/, "");
      lessonsList.push({
        slug,
        title: data.title || slug,
        order: data.order ?? 99,
        duration: data.duration ?? 30,
      });
    }

    lessonsList.sort((a, b) => a.order - b.order);

    modules.push({
      slug: mod.slug,
      order: mod.order,
      title: mod.title,
      domain: mod.domain,
      weight: mod.weight,
      description: mod.description,
      accent: mod.accent || "#38f0c8",
      lessons: lessonsList,
    });
  }

  modules.sort((a, b) => a.order - b.order);
  return modules;
}

export function getLesson(moduleSlug: string, lessonSlug: string): Lesson | null {
  const modDir = path.join(CCNA_DIR, "modules", moduleSlug);
  if (!fs.existsSync(modDir)) return null;

  const files = fs.readdirSync(modDir).filter((f) => f.endsWith(".md"));
  const matchFile = files.find(
    (f) => f === `${lessonSlug}.md` || f.replace(/^\d+-/, "") === `${lessonSlug}.md`
  );

  if (!matchFile) return null;

  const fullPath = path.join(modDir, matchFile);
  const raw = fs.readFileSync(fullPath, "utf8");
  const parsed = matter(raw);

  return {
    slug: lessonSlug,
    moduleSlug,
    meta: parsed.data as LessonMeta,
    content: parsed.content,
  };
}

export function getAllLabs(): Lab[] {
  const labsDir = path.join(CCNA_DIR, "labs");
  if (!fs.existsSync(labsDir)) return [];

  const dirs = fs.readdirSync(labsDir).filter((d) => {
    return fs.statSync(path.join(labsDir, d)).isDirectory();
  });

  const labs: Lab[] = [];

  for (const dir of dirs) {
    const labJsonPath = path.join(labsDir, dir, "lab.json");
    if (!fs.existsSync(labJsonPath)) continue;
    const labData = JSON.parse(fs.readFileSync(labJsonPath, "utf8"));

    const guidePath = path.join(labsDir, dir, "guide.md");
    const solutionPath = path.join(labsDir, dir, "solution.md");

    const guide = fs.existsSync(guidePath) ? fs.readFileSync(guidePath, "utf8") : "";
    const solution = fs.existsSync(solutionPath) ? fs.readFileSync(solutionPath, "utf8") : "";

    labs.push({
      ...labData,
      guide,
      solution,
    });
  }

  labs.sort((a, b) => a.order - b.order);
  return labs;
}

function readLabDir(labDir: string, trackSlug?: string): Lab | null {
  const labJsonPath = path.join(labDir, "lab.json");
  if (!fs.existsSync(labJsonPath)) return null;

  const labData = JSON.parse(fs.readFileSync(labJsonPath, "utf8"));
  const guidePath = path.join(labDir, "guide.md");
  const solutionPath = path.join(labDir, "solution.md");

  const guide = fs.existsSync(guidePath) ? fs.readFileSync(guidePath, "utf8") : "";
  const solution = fs.existsSync(solutionPath) ? fs.readFileSync(solutionPath, "utf8") : "";

  return {
    ...labData,
    trackSlug: trackSlug || labData.trackSlug,
    guide,
    solution,
  };
}

export function getLab(slug: string): Lab | null {
  const ccnaLab = readLabDir(path.join(CCNA_DIR, "labs", slug), "ccna");
  if (ccnaLab) return ccnaLab;

  if (fs.existsSync(TRACKS_DIR)) {
    const trackDirs = fs.readdirSync(TRACKS_DIR).filter((d) =>
      fs.statSync(path.join(TRACKS_DIR, d)).isDirectory()
    );
    for (const td of trackDirs) {
      const candidate = readLabDir(path.join(TRACKS_DIR, td, "labs", slug), td);
      if (candidate) return candidate;
    }
  }
  return null;
}

export function getAllTracks(): Track[] {
  if (!fs.existsSync(TRACKS_DIR)) return [];
  const dirs = fs.readdirSync(TRACKS_DIR).filter((d) =>
    fs.statSync(path.join(TRACKS_DIR, d)).isDirectory()
  );

  const tracks: Track[] = [];
  for (const dir of dirs) {
    const t = getTrack(dir);
    if (t) tracks.push(t);
  }
  tracks.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  return tracks;
}

export function getTrack(trackSlug: string): Track | null {
  const tDir = path.join(TRACKS_DIR, trackSlug);
  const metaPath = path.join(tDir, "track.json");
  if (!fs.existsSync(metaPath)) return null;

  const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
  const labsDir = path.join(tDir, "labs");
  const labs: Lab[] = [];

  if (fs.existsSync(labsDir)) {
    const labDirs = fs.readdirSync(labsDir).filter((d) =>
      fs.statSync(path.join(labsDir, d)).isDirectory()
    );
    for (const ld of labDirs) {
      const lab = readLabDir(path.join(labsDir, ld), trackSlug);
      if (lab) labs.push(lab);
    }
    labs.sort((a, b) => a.order - b.order);
  }

  return {
    slug: trackSlug,
    order: meta.order ?? 99,
    title: meta.title,
    subtitle: meta.subtitle || "",
    badge: meta.badge || "",
    color: meta.color || "#38f0c8",
    description: meta.description || "",
    osNotes: meta.osNotes,
    modules: meta.modules || [],
    labs,
  };
}

export function getTrackLab(trackSlug: string, labSlug: string): Lab | null {
  return readLabDir(path.join(TRACKS_DIR, trackSlug, "labs", labSlug), trackSlug);
}

export function getAllManuals(): Manual[] {
  const manualsDir = path.join(CONTENT_DIR, "manuals");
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
  return manuals;
}

export function getManual(slug: string): Manual | null {
  const file = path.join(CONTENT_DIR, "manuals", `${slug}.md`);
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

export function getCCNAExam(): any {
  const examFile = path.join(CONTENT_DIR, "exams", "ccna-practice.json");
  if (!fs.existsSync(examFile)) return null;
  return JSON.parse(fs.readFileSync(examFile, "utf8"));
}

import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Clock,
  Terminal,
  Server,
  Shield,
  CheckCircle2,
  Cpu,
  BookOpen,
} from "lucide-react";
import { getTrack, getTrackExams } from "@/lib/content";
import { getDb } from "@/lib/db";
import { Badge, Panel } from "@/components/ui";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{
    trackSlug: string;
  }>;
}

export default async function TrackDetailPage({ params }: Props) {
  const { trackSlug } = await params;
  const track = getTrack(trackSlug);
  if (!track) notFound();

  let completedSlugs = new Set<string>();
  let completedLessonKeys = new Set<string>();
  try {
    const db = getDb();
    const rows = db
      .prepare("SELECT lab_slug FROM lab_progress WHERE completed = 1 OR status = 'completed'")
      .all() as { lab_slug: string }[];
    completedSlugs = new Set(rows.map((r) => r.lab_slug));

    const lRows = db
      .prepare("SELECT module_slug, lesson_slug FROM lesson_progress WHERE completed = 1")
      .all() as { module_slug: string; lesson_slug: string }[];
    completedLessonKeys = new Set(lRows.map((r) => `${r.module_slug}:${r.lesson_slug}`));
  } catch {}

  const completedCount = track.labs.filter((l) => completedSlugs.has(l.slug)).length;
  const freeCount = track.labs.filter((l) => l.free).length;
  const totalTrackLessons = track.modules.reduce((acc, m) => acc + (m.lessons?.length || 0), 0);
  const completedLessonsCount = track.modules.reduce(
    (acc, m) =>
      acc + (m.lessons || []).filter((l) => completedLessonKeys.has(`${m.slug}:${l.slug}`)).length,
    0
  );
  const trackExam = getTrackExams()?.[track.slug] ?? null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8 space-y-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-slate-400 font-mono">
        <Link href="/" className="hover:text-signal transition-colors duration-150">
          Inicio
        </Link>
        <span>/</span>
        <Link href="/catalog" className="hover:text-signal transition-colors duration-150">
          Catálogo
        </Link>
        <span>/</span>
        <span className="text-slate-300 font-medium">{track.title}</span>
      </nav>

      {/* Hero */}
      <Panel className="p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <Badge
              tone="signal"
              className="rounded-full px-3 py-1 text-[11px] font-bold border-transparent"
              style={{ backgroundColor: `${track.color}20`, color: track.color }}
            >
              <Shield className="h-3.5 w-3.5" />
              {track.badge || `${track.labs.length} Laboratorios`}
            </Badge>
            <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              {track.title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {track.description}
            </p>
            {trackExam && (
              <div className="pt-1 flex flex-wrap items-center gap-2.5">
                <Link
                  href={`/exam?bank=${track.slug}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-signal px-4 py-2 text-xs font-bold text-ink-950 hover:bg-signal-dim shadow-glow whitespace-nowrap transition-colors duration-150"
                >
                  <Award className="h-4 w-4" />
                  Simulador de Examen ({Array.isArray(trackExam.questions) ? trackExam.questions.length : 60}P)
                </Link>
              </div>
            )}
          </div>

          <Panel variant="well" className="p-4 min-w-[220px] space-y-2 text-xs font-mono tabular-nums">
            {totalTrackLessons > 0 && (
              <div className="flex justify-between">
                <span className="text-slate-400">Lecciones:</span>
                <span className="font-bold text-white">
                  {completedLessonsCount}/{totalTrackLessons}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-400">Labs totales:</span>
              <span className="font-bold text-white">{track.labs.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Módulos:</span>
              <span className="font-bold text-white">{track.modules.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Completados:</span>
              <span className="font-bold text-emerald-400">
                {completedCount}/{track.labs.length}
              </span>
            </div>
            {freeCount > 0 && (
              <div className="flex justify-between">
                <span className="text-slate-400">Acceso libre base:</span>
                <span className="font-bold text-signal">{freeCount} gratis</span>
              </div>
            )}
          </Panel>
        </div>

        {track.osNotes && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 px-4 py-2.5 text-xs text-amber-200 flex items-center gap-2">
            <Cpu className="h-4 w-4 text-amber-400 shrink-0" />
            <span>{track.osNotes}</span>
          </div>
        )}
      </Panel>

      {/* Labs by Module */}
      <div id="labs" className="space-y-8">
        {track.modules
          .slice()
          .sort((a, b) => a.order - b.order)
          .map((mod) => {
            const modLabs = track.labs.filter((l) => l.module === mod.slug);
            const modLessons = mod.lessons || [];
            if (modLabs.length === 0 && modLessons.length === 0) return null;

            return (
              <section key={mod.slug} className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-ink-800 pb-3">
                  <div>
                    <div className="font-mono text-[11px] uppercase tracking-wider text-signal">
                      Módulo {mod.order}
                    </div>
                    <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                      {mod.title}
                    </h2>
                    <p className="text-xs text-slate-400">{mod.description}</p>
                  </div>
                  <Badge tone="neutral" className="px-3 py-1 text-[11px] tabular-nums shrink-0 self-start">
                    {modLessons.length > 0 ? `${modLessons.length} lecciones · ` : ""}
                    {modLabs.length} {modLabs.length === 1 ? "laboratorio" : "laboratorios"}
                  </Badge>
                </div>

                {modLessons.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {modLessons.map((lesson) => {
                      const lessonDone = completedLessonKeys.has(`${mod.slug}:${lesson.slug}`);
                      return (
                        <Link
                          key={lesson.slug}
                          href={`/tracks/${track.slug}/study/${mod.slug}/${lesson.slug}`}
                          className="group flex items-center justify-between gap-3 rounded-xl border border-indigo-500/25 bg-[#070d1b] px-4 py-3 transition-colors duration-150 hover:border-signal/60 hover:bg-[#0b1326]"
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <BookOpen className="h-4 w-4 text-indigo-400 shrink-0 mt-0.5" />
                            <div className="min-w-0">
                              <div className="font-mono text-[10px] tabular-nums text-indigo-300">
                                LECCIÓN {lesson.order} · {lesson.duration} min
                              </div>
                              <div className="text-xs font-semibold text-white group-hover:text-signal truncate">
                                {lesson.title}
                              </div>
                            </div>
                          </div>
                          {lessonDone ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                          ) : (
                            <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-signal shrink-0" />
                          )}
                        </Link>
                      );
                    })}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {modLabs.map((lab) => {
                    const isDone = completedSlugs.has(lab.slug);
                    return (
                      <Link
                        key={lab.slug}
                        href={`/tracks/${track.slug}/labs/${lab.slug}`}
                        className="group block h-full"
                      >
                        <Panel className="flex h-full flex-col justify-between p-5 space-y-4 transition-colors duration-150 group-hover:border-signal/50 group-hover:shadow-glow">
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <Badge tone="signal" className="text-[11px] font-bold tabular-nums">
                                Lab {lab.order}
                              </Badge>
                              <div className="flex items-center gap-1.5">
                                {lab.free && (
                                  <Badge tone="success" className="font-bold">
                                    Gratis
                                  </Badge>
                                )}
                                {isDone && (
                                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                                )}
                              </div>
                            </div>

                            <h3 className="font-display text-sm sm:text-base font-bold text-white group-hover:text-signal transition-colors duration-150">
                              {lab.title}
                            </h3>

                            <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                              {lab.summary}
                            </p>
                          </div>

                          <div className="space-y-3 pt-2 border-t border-ink-800/80">
                            <div className="flex flex-wrap gap-1.5">
                              {lab.devices.slice(0, 4).map((d) => (
                                <Badge
                                  key={d.name}
                                  tone="neutral"
                                  className="border-slate-800 bg-[#05080f] text-slate-300 font-medium"
                                >
                                  <Server className="h-2.5 w-2.5 text-signal" />
                                  {d.name}
                                </Badge>
                              ))}
                              {lab.devices.length > 4 && (
                                <Badge
                                  tone="neutral"
                                  className="border-slate-800 bg-[#05080f] text-slate-400 tabular-nums"
                                >
                                  +{lab.devices.length - 4}
                                </Badge>
                              )}
                            </div>

                            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3 text-signal" />
                                {lab.duration} min · {lab.checks.length} checks
                              </span>
                              <span className="flex items-center gap-1 font-bold text-signal group-hover:translate-x-0.5 transition-transform duration-150">
                                Abrir GNS3 <ArrowRight className="h-3 w-3" />
                              </span>
                            </div>
                          </div>
                        </Panel>
                      </Link>
                    );
                  })}
                </div>
              </section>
            );
          })}
      </div>

      {/* Back to catalog */}
      <div className="pt-4 border-t border-ink-800 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/catalog"
          className="inline-flex items-center gap-2 rounded-xl border border-ink-800 bg-ink-900 px-4 py-2 text-xs font-semibold text-slate-300 hover:border-signal hover:text-white whitespace-nowrap transition-colors duration-150"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver al Catálogo Completo
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          {trackExam && (
            <Link
              href={`/exam?bank=${track.slug}`}
              className="inline-flex items-center gap-2 rounded-xl bg-signal px-4 py-2 text-xs font-bold text-ink-950 hover:bg-signal-dim shadow-glow whitespace-nowrap transition-colors duration-150"
            >
              <Award className="h-4 w-4" />
              Simulador de Examen
            </Link>
          )}
          <Link
            href="/sandbox"
            className="inline-flex items-center gap-2 rounded-xl border border-signal/40 bg-signal/15 px-4 py-2 text-xs font-bold text-signal hover:bg-signal/25 whitespace-nowrap transition-colors duration-150"
          >
            <Terminal className="h-4 w-4" />
            Abrir Sandbox Visual
          </Link>
        </div>
      </div>
    </div>
  );
}

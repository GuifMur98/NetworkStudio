import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Clock,
  CheckCircle,
  ArrowRight,
  ArrowLeft,
  Terminal,
  Compass,
} from "lucide-react";
import { getTrack, getTrackLesson, getTrackLab } from "@/lib/content";
import { AudioPlayer } from "@/components/AudioPlayer";
import { QuizWidget } from "@/components/QuizWidget";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { LessonOutlineClient } from "@/components/LessonOutlineClient";
import { extractMarkdownHeadings } from "@/lib/markdown-toc";

interface Props {
  params: Promise<{
    trackSlug: string;
    moduleSlug: string;
    lessonSlug: string;
  }>;
}

export const dynamic = "force-dynamic";

export default async function TrackLessonPage({ params }: Props) {
  const { trackSlug, moduleSlug, lessonSlug } = await params;
  const track = getTrack(trackSlug);
  const lesson = getTrackLesson(trackSlug, moduleSlug, lessonSlug);

  if (!track || !lesson) {
    notFound();
  }

  const currentModule = track.modules.find((m) => m.slug === moduleSlug);
  const currentLessons = currentModule?.lessons || [];
  const currentIdx = currentLessons.findIndex((l) => l.slug === lessonSlug);
  const prevLesson = currentIdx > 0 ? currentLessons[currentIdx - 1] : null;
  const nextLesson =
    currentIdx >= 0 && currentIdx < currentLessons.length - 1
      ? currentLessons[currentIdx + 1]
      : null;

  const associatedLab = lesson.meta.lab ? getTrackLab(trackSlug, lesson.meta.lab) : null;
  const headings = extractMarkdownHeadings(lesson.content);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      <nav className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono">
        <Link href="/" className="hover:text-signal transition">
          Inicio
        </Link>
        <span>/</span>
        <Link href="/catalog" className="hover:text-signal transition">
          Catálogo
        </Link>
        <span>/</span>
        <Link href={`/tracks/${track.slug}`} className="hover:text-signal transition">
          {track.title}
        </Link>
        <span>/</span>
        <span className="text-slate-300 font-medium truncate max-w-xs">
          {lesson.meta.title}
        </span>
      </nav>

      <div className="space-y-4 border-b border-ink-800 pb-6">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="rounded px-2.5 py-0.5 text-xs font-mono font-bold"
            style={{
              backgroundColor: `${track.color || "#38f0c8"}20`,
              color: track.color || "#38f0c8",
            }}
          >
            Módulo {currentModule?.order ?? ""}: {currentModule?.title || moduleSlug}
          </span>

          <span className="flex items-center gap-1 rounded bg-ink-900 border border-ink-800 px-2 py-0.5 text-xs font-mono text-slate-400">
            <Clock className="h-3 w-3 text-signal" />
            {lesson.meta.duration} min
          </span>

          {(lesson.meta.examTopics || []).map((top) => (
            <span
              key={top}
              className="rounded bg-ink-900 border border-ink-800 px-2 py-0.5 text-xs font-mono text-slate-300"
            >
              Topic {top}
            </span>
          ))}
        </div>

        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight">
          {lesson.meta.title}
        </h1>

        {associatedLab && (
          <div className="rounded-xl border border-signal/30 bg-signal/10 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-glow">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-signal/20 text-signal">
                <Terminal className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-white">
                  Laboratorio Práctico en GNS3 Disponible
                </div>
                <div className="text-xs text-slate-300">
                  {associatedLab.title} ({associatedLab.duration} min)
                </div>
              </div>
            </div>
            <Link
              href={`/tracks/${track.slug}/labs/${associatedLab.slug}`}
              className="flex items-center gap-1.5 rounded-lg bg-signal px-4 py-2 text-xs font-bold text-ink-950 transition hover:bg-signal-dim shrink-0"
            >
              Abrir Laboratorio
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </div>

      <AudioPlayer title={lesson.meta.title} textToRead={lesson.content} />

      {lesson.meta.objectives && lesson.meta.objectives.length > 0 && (
        <div className="rounded-xl border border-ink-800 bg-ink-900/60 p-5 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-signal flex items-center gap-2">
            <CheckCircle className="h-4 w-4" />
            Objetivos Clave de la Lección
          </h3>
          <ul className="space-y-2 text-xs sm:text-sm text-slate-300">
            {lesson.meta.objectives.map((obj, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="text-signal font-mono font-bold mt-0.5">•</span>
                <span className="leading-relaxed">{obj}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div
        className={`grid grid-cols-1 gap-6 items-start ${
          headings.length > 0 ? "xl:grid-cols-[minmax(0,1fr)_16rem]" : ""
        }`}
      >
        <article className="noc-panel rounded-2xl p-6 sm:p-8 min-w-0 w-full overflow-hidden">
          <MarkdownRenderer content={lesson.content} />
        </article>
        <LessonOutlineClient headings={headings} title="En esta lección" />
      </div>

      {lesson.meta.quiz && lesson.meta.quiz.length > 0 && (
        <div className="pt-6 border-t border-ink-800">
          <QuizWidget
            quiz={lesson.meta.quiz}
            lessonSlug={lesson.slug}
            moduleSlug={moduleSlug}
          />
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-ink-800 text-xs">
        {prevLesson ? (
          <Link
            href={`/tracks/${track.slug}/study/${moduleSlug}/${prevLesson.slug}`}
            className="flex items-center gap-2 rounded-xl border border-ink-800 bg-ink-900 px-4 py-2.5 text-slate-300 hover:border-signal hover:text-white transition w-full sm:w-auto"
          >
            <ArrowLeft className="h-4 w-4" />
            <div className="text-left">
              <div className="text-[10px] text-slate-500 uppercase font-mono">Anterior</div>
              <div className="font-semibold line-clamp-1">{prevLesson.title}</div>
            </div>
          </Link>
        ) : (
          <div />
        )}

        {nextLesson ? (
          <Link
            href={`/tracks/${track.slug}/study/${moduleSlug}/${nextLesson.slug}`}
            className="flex items-center gap-2 rounded-xl border border-ink-800 bg-ink-900 px-4 py-2.5 text-slate-300 hover:border-signal hover:text-white transition w-full sm:w-auto justify-end text-right"
          >
            <div className="text-right">
              <div className="text-[10px] text-slate-500 uppercase font-mono">Siguiente</div>
              <div className="font-semibold line-clamp-1">{nextLesson.title}</div>
            </div>
            <ArrowRight className="h-4 w-4" />
          </Link>
        ) : (
          <Link
            href={`/tracks/${track.slug}`}
            className="flex items-center gap-2 rounded-xl bg-signal px-4 py-2.5 font-bold text-ink-950 transition hover:bg-signal-dim shadow-glow"
          >
            <span>Volver al Track {track.title}</span>
            <Compass className="h-4 w-4" />
          </Link>
        )}
      </div>
    </div>
  );
}

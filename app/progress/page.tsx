import Link from "next/link";
import {
  Activity,
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  Terminal,
  Flame,
  ArrowRight,
} from "lucide-react";
import { getAllLabs, getAllModules, getAllTracks } from "@/lib/content";
import { getDb } from "@/lib/db";
import { InfraHealthCard } from "@/components/InfraHealthCard";
import { Badge, EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";

export default function ProgressPage() {
  const modules = getAllModules();
  const ccnaLabs = getAllLabs(false);
  const tracks = getAllTracks(false);
  const db = getDb();

  const lessonRows = db.prepare("SELECT * FROM lesson_progress").all() as any[];
  const labRows = db.prepare("SELECT * FROM lab_progress").all() as any[];
  const examRows = db
    .prepare("SELECT * FROM exam_attempts ORDER BY created_at DESC LIMIT 10")
    .all() as any[];
  const subnetRow = (db.prepare("SELECT * FROM subnet_stats WHERE id = 1").get() as any) || {
    total_attempted: 0,
    correct_count: 0,
    current_streak: 0,
    best_streak: 0,
  };

  const completedLessonSet = new Set(
    lessonRows.filter((r) => r.completed === 1).map((r) => `${r.module_slug}:${r.lesson_slug}`)
  );
  const completedLabSet = new Set(
    labRows.filter((r) => r.completed === 1 || r.status === "completed").map((r) => r.lab_slug)
  );

  const totalCcnaLessons = modules.reduce((acc, m) => acc + m.lessons.length, 0);
  const totalTrackLessons = tracks.reduce(
    (acc, t) => acc + t.modules.reduce((ma, m) => ma + (m.lessons?.length || 0), 0),
    0
  );
  const totalAllLessons = totalCcnaLessons + totalTrackLessons;
  const ccnaLessonsDone = modules.reduce(
    (acc, m) => acc + m.lessons.filter((l) => completedLessonSet.has(`${m.slug}:${l.slug}`)).length,
    0
  );
  const trackLessonsDone = tracks.reduce(
    (acc, t) =>
      acc +
      t.modules.reduce(
        (ma, m) =>
          ma + (m.lessons || []).filter((l) => completedLessonSet.has(`${m.slug}:${l.slug}`)).length,
        0
      ),
    0
  );
  const totalAllLessonsDone = ccnaLessonsDone + trackLessonsDone;
  const ccnaLabsDone = ccnaLabs.filter((l) => completedLabSet.has(l.slug)).length;

  const totalAllLabs = ccnaLabs.length + tracks.reduce((acc, t) => acc + t.labs.length, 0);
  const totalAllLabsDone =
    ccnaLabsDone +
    tracks.reduce((acc, t) => acc + t.labs.filter((l) => completedLabSet.has(l.slug)).length, 0);

  const subnetAttempts = subnetRow.total_attempted || 0;
  const subnetCorrect = subnetRow.correct_count || 0;
  const subnetAcc = subnetAttempts > 0 ? Math.round((subnetCorrect / subnetAttempts) * 100) : 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="noc-panel rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-signal/30 bg-signal/10 px-3 py-1 font-mono text-[11px] font-semibold text-signal">
            <Activity className="h-3.5 w-3.5" />
            ANALÍTICAS &amp; TELEMETRÍA DE ESTUDIO
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-2">
            Panel de Progreso y Salud de Infraestructura
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Seguimiento consolidado de {totalAllLessons} lecciones, {totalAllLabs} laboratorios GNS3 multi-ruta, simulacros de examen y estado del servidor.
          </p>
        </div>

        <Link
          href="/ccna"
          className="flex items-center gap-2 rounded-xl bg-signal px-5 py-2.5 text-xs font-bold text-ink-950 hover:bg-signal-dim shadow-glow transition shrink-0"
        >
          <Compass className="h-4 w-4" />
          Continuar Ruta CCNA
        </Link>
      </div>

      {/* Top KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="noc-panel rounded-2xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Lecciones Completadas</span>
            <BookOpen className="h-4 w-4 text-signal" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-white">
            {totalAllLessonsDone} / {totalAllLessons}
          </div>
          <div className="text-[11px] font-mono text-signal">
            {ccnaLessonsDone}/{totalCcnaLessons} en CCNA · {trackLessonsDone} en Tracks
          </div>
        </div>

        <div className="noc-panel rounded-2xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Laboratorios Aprobados</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-white">
            {totalAllLabsDone} / {totalAllLabs}
          </div>
          <div className="text-[11px] font-mono text-emerald-400">
            {ccnaLabsDone}/{ccnaLabs.length} en CCNA · {totalAllLabsDone - ccnaLabsDone} en Tracks
          </div>
        </div>

        <div className="noc-panel rounded-2xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Precisión Subneteo</span>
            <Flame className="h-4 w-4 text-amber-400" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-white">{subnetAcc}%</div>
          <div className="text-[11px] font-mono text-slate-400">
            {subnetCorrect}/{subnetAttempts} aciertos · Mejor racha: {subnetRow.best_streak || 0}
          </div>
        </div>

        <div className="noc-panel rounded-2xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Simulacros CCNA</span>
            <Award className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-white">
            {examRows.length > 0 ? `${examRows[0].score} pts` : "Sin intentos"}
          </div>
          <div className="text-[11px] font-mono text-slate-400">
            {examRows.length} intento(s) registrado(s)
          </div>
        </div>
      </div>

      {/* Live GNS3 & AI Brain Health */}
      <InfraHealthCard />

      {/* CCNA Module Breakdown + Multi-Track Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="noc-panel rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Compass className="h-4 w-4 text-signal" />
              Progreso por Módulo CCNA 200-301
            </h2>
            <span className="text-[11px] font-mono text-slate-400">6 Módulos</span>
          </div>

          <div className="space-y-3">
            {modules.map((m) => {
              const done = m.lessons.filter((l) =>
                completedLessonSet.has(`${m.slug}:${l.slug}`)
              ).length;
              const modLabs = ccnaLabs.filter((l) => l.module === m.slug);
              const modLabsDone = modLabs.filter((l) => completedLabSet.has(l.slug)).length;
              const pct =
                m.lessons.length + modLabs.length > 0
                  ? Math.round(((done + modLabsDone) / (m.lessons.length + modLabs.length)) * 100)
                  : 0;

              return (
                <div key={m.slug} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <Link
                      href={`/ccna/study/${m.slug}/${m.lessons[0]?.slug || ""}`}
                      className="font-semibold text-slate-200 hover:text-signal transition truncate max-w-[280px]"
                    >
                      {m.order}. {m.title}
                    </Link>
                    <span className="font-mono text-[11px] text-slate-400">
                      {done}/{m.lessons.length} lec · {modLabsDone}/{modLabs.length} labs ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#05080f] overflow-hidden border border-slate-800/80">
                    <div
                      className="h-full w-full origin-left rounded-full bg-signal transition-transform duration-200 ease-[var(--ease-out)]"
                      style={{ transform: `scaleX(${Math.max(0, Math.min(1, pct / 100))})` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Multi-track breakdown */}
        <div className="noc-panel rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Terminal className="h-4 w-4 text-signal" />
              Avance en Rutas de Especialización
            </h2>
            <span className="text-[11px] font-mono text-slate-400">{tracks.length} Rutas</span>
          </div>

          <div className="space-y-3">
            {tracks.map((t) => {
              const tLessons = t.modules.reduce((acc, m) => acc + (m.lessons?.length || 0), 0);
              const tLessonsDone = t.modules.reduce(
                (acc, m) =>
                  acc + (m.lessons || []).filter((l) => completedLessonSet.has(`${m.slug}:${l.slug}`)).length,
                0
              );
              const tLabsDone = t.labs.filter((l) => completedLabSet.has(l.slug)).length;
              const tTotal = tLessons + t.labs.length;
              const tDone = tLessonsDone + tLabsDone;
              const pct = tTotal > 0 ? Math.round((tDone / tTotal) * 100) : 0;
              return (
                <div
                  key={t.slug}
                  className="rounded-xl border border-slate-800 bg-[#05080f] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <Link
                      href={`/tracks/${t.slug}`}
                      className="font-bold text-white hover:text-signal transition flex items-center gap-1.5"
                    >
                      <span>{t.title}</span>
                      <ArrowRight className="h-3 w-3 text-signal" />
                    </Link>
                    <span className="font-mono text-[11px] tabular-nums" style={{ color: t.color }}>
                      {tLessonsDone}/{tLessons} lecc · {tLabsDone}/{t.labs.length} labs ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className="h-full w-full origin-left rounded-full transition-transform duration-200 ease-[var(--ease-out)]"
                      style={{
                        transform: `scaleX(${Math.max(0, Math.min(1, pct / 100))})`,
                        backgroundColor: t.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Exam Attempts History */}
      <div className="noc-panel rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Award className="h-4 w-4 text-signal" />
            Historial de Intentos — Simulador CCNA
          </h2>
          <Link href="/exam/ccna" className="text-xs font-bold text-signal hover:underline">
            Ir al Simulador →
          </Link>
        </div>

        {examRows.length === 0 ? (
          <EmptyState
            icon={<Award className="h-5 w-5 text-signal" />}
            title="Sin simulacros completados aún"
            description="Realiza un simulacro de 15, 30, 60 o 90 preguntas para medir tu nivel por dominio."
            action={
              <Link
                href="/exam/ccna"
                className="inline-flex items-center gap-1.5 rounded-xl bg-signal px-4 py-2 text-xs font-bold text-ink-950 hover:bg-signal-dim transition"
              >
                Iniciar Simulacro
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-4">Simulacro</th>
                  <th className="py-2 pr-4">Puntaje</th>
                  <th className="py-2 pr-4">Porcentaje</th>
                  <th className="py-2 pr-4">Estado</th>
                  <th className="py-2 pr-4">Tiempo</th>
                  <th className="py-2">Fecha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {examRows.map((e) => (
                  <tr key={e.id} className="text-slate-300">
                    <td className="py-2 pr-4 text-white">{e.exam_id}</td>
                    <td className="py-2 pr-4 font-bold text-white">
                      {e.score}/{e.max_score}
                    </td>
                    <td className="py-2 pr-4 text-signal">{Math.round(e.percentage)}%</td>
                    <td className="py-2 pr-4">
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                          e.passed
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-rose-500/15 text-rose-300"
                        }`}
                      >
                        {e.passed ? "APROBADO" : "REPROBADO"}
                      </span>
                    </td>
                    <td className="py-2 pr-4 text-slate-400">
                      {Math.floor(e.time_spent_seconds / 60)}m {e.time_spent_seconds % 60}s
                    </td>
                    <td className="py-2 text-slate-500">
                      {new Date(e.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

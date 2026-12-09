"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Award,
  Clock,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Bookmark,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  AlertTriangle,
  History,
  Layers,
  Printer,
  Filter,
  Eye,
} from "lucide-react";

interface ExamQuestion {
  id: number;
  domain: string;
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

interface ExamData {
  title: string;
  description: string;
  durationMinutes: number;
  passingScore: number;
  maxScore: number;
  domains: { id: string; name: string; weight: number }[];
  questions: ExamQuestion[];
}

interface PastAttempt {
  id: number;
  score: number;
  max_score: number;
  percentage: number;
  passed: number;
  time_spent_seconds: number;
  created_at: string;
}

type ExamMode = "15" | "30" | "40" | "60" | "90";

const MODE_META: Record<ExamMode, { count: number; mins: number; label: string }> = {
  "15": { count: 15, mins: 25, label: "Rápido (15P · 25 min)" },
  "30": { count: 30, mins: 45, label: "Intermedio (30P · 45 min)" },
  "40": { count: 40, mins: 60, label: "Kali Completo (40P · 60 min)" },
  "60": { count: 60, mins: 90, label: "Track Completo (60P · 90 min)" },
  "90": { count: 90, mins: 120, label: "Banco Maestro (90P · 120 min)" },
};

const BANK_LABELS: { id: string; label: string }[] = [
  { id: "ccna", label: "CCNA 200-301" },
  { id: "ccnp", label: "CCNP ENCOR/SPCOR" },
  { id: "fortigate", label: "FortiGate" },
  { id: "ccna-security", label: "CCNA Security" },
  { id: "linux-rhcsa", label: "Linux RHCSA" },
  { id: "kali-linux", label: "Kali Linux" },
];

function selectQuestionsForMode(
  pool: ExamQuestion[],
  count: number,
  domainsMeta?: { id: string; weight?: number }[]
): ExamQuestion[] {
  if (count >= pool.length) return [...pool];
  // Group by domain and shuffle inside each domain
  const byDomain: Record<string, ExamQuestion[]> = {};
  for (const q of pool) {
    if (!byDomain[q.domain]) byDomain[q.domain] = [];
    byDomain[q.domain].push(q);
  }
  const domains = Object.keys(byDomain).sort();
  for (const d of domains) {
    const arr = byDomain[d];
    for (let k = arr.length - 1; k > 0; k--) {
      const j = Math.floor(Math.random() * (k + 1));
      [arr[k], arr[j]] = [arr[j], arr[k]];
    }
  }

  const weightByDomain = new Map<string, number>();
  if (domainsMeta && domainsMeta.length > 0) {
    for (const dm of domainsMeta) {
      if (typeof dm.weight === "number" && dm.weight > 0) {
        weightByDomain.set(dm.id, dm.weight);
      }
    }
  }
  const totalWeight = domains.reduce((acc, d) => acc + (weightByDomain.get(d) ?? 0), 0);
  const picked: ExamQuestion[] = [];

  if (totalWeight > 0) {
    // Proportional allocation by domain weight (largest-remainder), capped by available questions
    const quotas = new Map<string, number>();
    let assigned = 0;
    const remainders = domains.map((d) => {
      const exact = (count * (weightByDomain.get(d) || 0)) / totalWeight;
      const base = Math.min(byDomain[d].length, Math.floor(exact));
      quotas.set(d, base);
      assigned += base;
      return { d, frac: exact - Math.floor(exact) };
    });
    remainders.sort((a, b) => b.frac - a.frac);
    let safety = 0;
    while (assigned < count && safety < domains.length * 4) {
      for (const item of remainders) {
        if (assigned >= count) break;
        const cur = quotas.get(item.d) || 0;
        if (cur < byDomain[item.d].length) {
          quotas.set(item.d, cur + 1);
          assigned++;
        }
      }
      safety++;
    }
    for (const d of domains) {
      picked.push(...byDomain[d].slice(0, quotas.get(d) || 0));
    }
  } else {
    const perDom = Math.floor(count / domains.length);
    const remainder = count % domains.length;
    domains.forEach((d, i) => {
      const take = perDom + (i < remainder ? 1 : 0);
      picked.push(...byDomain[d].slice(0, take));
    });
  }

  // Final shuffle
  for (let k = picked.length - 1; k > 0; k--) {
    const j = Math.floor(Math.random() * (k + 1));
    [picked[k], picked[j]] = [picked[j], picked[k]];
  }
  return picked;
}

export function ExamSimulatorClient({
  exam: ccnaExam,
  trackExams = {},
}: {
  exam: ExamData;
  trackExams?: Record<string, ExamData>;
}) {
  const allBanks: Record<string, ExamData> = { ccna: ccnaExam, ...trackExams };
  const [bankId, setBankId] = useState<string>("ccna");
  const exam = allBanks[bankId] || ccnaExam;

  const availableModes: ExamMode[] =
    exam.questions.length >= 90
      ? ["15", "60", "90"]
      : exam.questions.length >= 40
        ? ["15", "30", "40"]
        : exam.questions.length >= 30
          ? ["15", "30"]
          : ["15"];

  const [mode, setMode] = useState<ExamMode>("15");
  const [studyMode, setStudyMode] = useState<"exam" | "flashcards">("exam");
  const [selectedDomain, setSelectedDomain] = useState<string>("ALL");
  const [flashRevealed, setFlashRevealed] = useState(false);
  const [flashKnown, setFlashKnown] = useState<Record<number, boolean>>({});
  const [activeQuestions, setActiveQuestions] = useState<ExamQuestion[]>(() =>
    exam.questions.slice(0, 15)
  );
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [flagged, setFlagged] = useState<Record<number, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(MODE_META["15"].mins * 60);
  const [timerActive, setTimerActive] = useState(true);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [history, setHistory] = useState<PastAttempt[]>([]);

  const loadHistory = useCallback(() => {
    fetch("/api/progress")
      .then((res) => res.json())
      .then((d) => {
        if (Array.isArray(d.recentExams)) setHistory(d.recentExams);
      })
      .catch(() => {});
  }, []);

  const buildPool = useCallback(
    (targetExam: ExamData, domainId: string) =>
      domainId === "ALL"
        ? targetExam.questions
        : targetExam.questions.filter((q) => q.domain === domainId),
    []
  );

  useEffect(() => {
    const pool = buildPool(exam, selectedDomain);
    setActiveQuestions(selectQuestionsForMode(pool, Math.min(15, pool.length), exam.domains));
    setFlashRevealed(false);
    loadHistory();
  }, [exam, selectedDomain, buildPool, loadHistory]);

  const startMode = (nextMode: ExamMode, targetExam: ExamData = exam, nextDomain: string = selectedDomain) => {
    const meta = MODE_META[nextMode];
    const pool = buildPool(targetExam, nextDomain);
    const count = nextDomain === "ALL" ? Math.min(meta.count, pool.length) : pool.length;
    setMode(nextMode);
    setActiveQuestions(selectQuestionsForMode(pool, Math.max(1, count), targetExam.domains));
    setSelectedAnswers({});
    setFlagged({});
    setFlashKnown({});
    setFlashRevealed(false);
    setSubmitted(false);
    setCurrentIdx(0);
    setTimeLeft(meta.mins * 60);
    setTimerActive(true);
  };

  const switchBank = (nextId: string) => {
    const nextExam = allBanks[nextId];
    if (!nextExam) return;
    setBankId(nextId);
    setSelectedDomain("ALL");
    startMode("15", nextExam, "ALL");
  };

  const switchDomain = (nextDomain: string) => {
    setSelectedDomain(nextDomain);
    startMode(mode, exam, nextDomain);
  };

  const handleSubmitExam = useCallback(async () => {
    setSubmitted(true);
    setTimerActive(false);
    setShowConfirmModal(false);

    let correctCount = 0;
    const domainCorrect: Record<string, { correct: number; total: number }> = {};

    exam.domains.forEach((d) => {
      domainCorrect[d.id] = { correct: 0, total: 0 };
    });

    activeQuestions.forEach((q, idx) => {
      if (domainCorrect[q.domain]) domainCorrect[q.domain].total++;
      if (selectedAnswers[idx] === q.answer) {
        correctCount++;
        if (domainCorrect[q.domain]) domainCorrect[q.domain].correct++;
      }
    });

    const totalQ = Math.max(1, activeQuestions.length);
    const score = Math.round(300 + (correctCount / totalQ) * 700);
    const passed = score >= exam.passingScore;

    const domainScores: Record<string, number> = {};
    Object.entries(domainCorrect).forEach(([dId, stats]) => {
      domainScores[dId] = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0;
    });

    try {
      await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "exam",
          payload: {
            examSlug: `${bankId}-practice-${mode}q`,
            score,
            maxScore: exam.maxScore,
            passed,
            timeSeconds: MODE_META[mode].mins * 60 - timeLeft,
            domainScores,
          },
        }),
      });
      loadHistory();
      window.dispatchEvent(new Event("ns:progress-updated"));
    } catch (e) {
      console.error("Error saving exam result:", e);
    }
  }, [activeQuestions, exam.domains, exam.maxScore, exam.passingScore, loadHistory, mode, selectedAnswers, timeLeft]);

  useEffect(() => {
    if (!timerActive || submitted) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmitExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timerActive, submitted, handleSubmitExam]);

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${mins.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const currentQ = activeQuestions[currentIdx] || exam.questions[0];

  const handleSelectOption = (optIdx: number) => {
    if (submitted) return;
    setSelectedAnswers((prev) => ({ ...prev, [currentIdx]: optIdx }));
  };

  const toggleFlag = (qIdx: number) => {
    setFlagged((prev) => ({ ...prev, [qIdx]: !prev[qIdx] }));
  };

  const handleRestart = () => {
    startMode(mode);
  };

  let correctCount = 0;
  if (submitted) {
    activeQuestions.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.answer) correctCount++;
    });
  }
  const calculatedScore = Math.round(
    300 + (correctCount / Math.max(1, activeQuestions.length)) * 700
  );
  const isPassed = calculatedScore >= exam.passingScore;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Bank Selector Tabs */}
      <div className="flex flex-wrap gap-2">
        {BANK_LABELS.filter((b) => !!allBanks[b.id]).map((b) => (
          <button
            key={b.id}
            onClick={() => switchBank(b.id)}
            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              bankId === b.id
                ? "border-signal/60 bg-signal/15 text-signal shadow-glow"
                : "border-slate-800 bg-[#070b14] text-slate-300 hover:border-slate-600 hover:text-white"
            }`}
          >
            {b.label}{" "}
            <span className="ml-1 font-mono text-[10px] opacity-80">
              ({allBanks[b.id].questions.length}P)
            </span>
          </button>
        ))}
      </div>

      {/* Top Exam Bar */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 border-b border-ink-800 pb-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-signal/30 bg-signal/10 px-3 py-1 text-xs font-semibold text-signal">
            <Award className="h-3.5 w-3.5" />
            Simulador Oficial • Banco de {exam.questions.length} preguntas
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight mt-1">{exam.title}</h1>
        </div>

        {/* Mode selector + Domain Filter + Flashcards + Timer + Submit */}
        <div className="flex flex-wrap items-center gap-2.5 print:hidden">
          <div className="flex rounded-xl border border-slate-700 bg-[#05080f] p-1 text-[11px] font-semibold">
            <button
              onClick={() => setStudyMode("exam")}
              className={`rounded-lg px-2.5 py-1.5 transition ${
                studyMode === "exam" ? "bg-signal text-ink-950 font-bold" : "text-slate-400 hover:text-white"
              }`}
            >
              Simulacro
            </button>
            <button
              onClick={() => {
                setStudyMode("flashcards");
                setFlashRevealed(false);
              }}
              className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 transition ${
                studyMode === "flashcards" ? "bg-amber-400 text-ink-950 font-bold" : "text-slate-400 hover:text-white"
              }`}
            >
              <Layers className="h-3 w-3" /> Tarjetas
            </button>
          </div>

          <label className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#05080f] px-2.5 py-1.5 text-[11px] text-slate-300">
            <Filter className="h-3.5 w-3.5 text-signal" />
            <select
              value={selectedDomain}
              onChange={(e) => switchDomain(e.target.value)}
              className="bg-transparent text-xs text-slate-200 focus:outline-none max-w-[165px]"
              aria-label="Filtrar por dominio"
            >
              <option value="ALL" className="bg-ink-950">Todos los dominios ({exam.questions.length})</option>
              {exam.domains.map((dom) => (
                <option key={dom.id} value={dom.id} className="bg-ink-950">
                  {dom.id} · {dom.name.slice(0, 28)}
                </option>
              ))}
            </select>
          </label>

          {studyMode === "exam" && selectedDomain === "ALL" && (
            <div className="flex rounded-xl border border-slate-700 bg-[#05080f] p-1 text-[11px] font-semibold">
              {availableModes.map((m) => (
                <button
                  key={m}
                  onClick={() => startMode(m)}
                  className={`rounded-lg px-2.5 py-1.5 transition ${
                    mode === m
                      ? "bg-signal text-ink-950 font-bold"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {m}P
                </button>
              ))}
            </div>
          )}

          {studyMode === "exam" && (
            <>
              <div
                className={`flex items-center gap-2 rounded-xl border px-4 py-2 font-mono text-sm font-bold shadow-sm ${
                  timeLeft < 300
                    ? "border-rose-500/40 bg-rose-950/20 text-rose-400 animate-pulse"
                    : "border-ink-800 bg-ink-900 text-signal"
                }`}
              >
                <Clock className="h-4 w-4" />
                <span>{submitted ? "00:00" : formatTime(timeLeft)}</span>
              </div>

              {!submitted ? (
                <button
                  onClick={() => setShowConfirmModal(true)}
                  className="flex items-center gap-2 rounded-xl bg-signal px-5 py-2 text-xs font-bold text-ink-950 hover:bg-signal-dim shadow-glow transition"
                >
                  Finalizar y Calificar
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => window.print()}
                    className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-ink-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:text-white transition"
                  >
                    <Printer className="h-4 w-4 text-signal" />
                    PDF / Imprimir
                  </button>
                  <button
                    onClick={handleRestart}
                    className="flex items-center gap-2 rounded-xl border border-ink-700 bg-ink-800 px-4 py-2 text-xs font-bold text-slate-200 hover:text-white transition"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Nuevo Intento Aleatorio
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Navigator Sidebar */}
        <div className="no-print lg:col-span-1 rounded-2xl border border-ink-800 bg-ink-900/80 p-5 space-y-4 shadow-xl self-start">
          <div className="flex items-center justify-between border-b border-ink-800 pb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Preguntas ({activeQuestions.length})
            </h3>
            <span className="text-xs font-mono text-signal">
              {Object.keys(selectedAnswers).length}/{activeQuestions.length}
            </span>
          </div>

          <div className="grid grid-cols-5 gap-2 font-mono text-xs max-h-72 overflow-y-auto pr-1">
            {activeQuestions.map((q, idx) => {
              const isAnswered = selectedAnswers[idx] !== undefined;
              const isFlagged = flagged[idx];
              const isCurrent = currentIdx === idx;

              let btnStyle = "border-ink-800 bg-ink-950 text-slate-400";
              if (isAnswered) btnStyle = "border-signal/50 bg-signal/15 text-signal font-bold";
              if (isFlagged) btnStyle = "border-amber-500/60 bg-amber-500/20 text-amber-300 font-bold";
              if (isCurrent) btnStyle += " ring-2 ring-signal";
              if (submitted) {
                const correct = selectedAnswers[idx] === q.answer;
                btnStyle = correct
                  ? "border-emerald-500 bg-emerald-500/20 text-emerald-300 font-bold"
                  : "border-rose-500 bg-rose-500/20 text-rose-300 font-bold";
              }

              return (
                <button
                  key={idx}
                  onClick={() => setCurrentIdx(idx)}
                  className={`relative flex h-9 w-9 items-center justify-center rounded-lg border transition ${btnStyle}`}
                >
                  {idx + 1}
                  {isFlagged && !submitted && (
                    <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-amber-400" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-ink-800/80 space-y-1.5 text-[11px] text-slate-400">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded bg-signal/30 border border-signal" />
              <span>Respondida</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded bg-amber-500/30 border border-amber-400" />
              <span>Marcada para revisión</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded bg-ink-950 border border-ink-800" />
              <span>Sin responder</span>
            </div>
          </div>
        </div>

        {/* Question Area / Flashcards Mode */}
        <div className="lg:col-span-3 space-y-6">
          {studyMode === "flashcards" ? (
            <div className="rounded-2xl border border-ink-800 bg-ink-900/80 p-6 sm:p-8 space-y-6 shadow-xl backdrop-blur-sm">
              <div className="flex items-center justify-between border-b border-ink-800 pb-3">
                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="text-amber-400 font-bold">
                    Tarjeta {currentIdx + 1} de {activeQuestions.length}
                  </span>
                  <span className="text-slate-600">•</span>
                  <span className="text-slate-400">Dominio {currentQ.domain}</span>
                </div>
                <span className="text-xs font-mono text-emerald-400">
                  Dominadas: {Object.values(flashKnown).filter(Boolean).length}/{activeQuestions.length}
                </span>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#05080f] p-6 space-y-4">
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                  Pregunta de estudio activo
                </div>
                <div className="text-base sm:text-lg font-bold text-white leading-relaxed whitespace-pre-line">
                  {currentQ.question}
                </div>

                {!flashRevealed ? (
                  <button
                    onClick={() => setFlashRevealed(true)}
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-ink-950 hover:bg-amber-300 transition"
                  >
                    <Eye className="h-4 w-4" />
                    Revelar Respuesta y Explicación
                  </button>
                ) : (
                  <div className="space-y-4 border-t border-slate-800 pt-4">
                    <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 space-y-1">
                      <div className="text-[11px] font-mono uppercase text-emerald-300">
                        Respuesta Correcta ({String.fromCharCode(65 + currentQ.answer)})
                      </div>
                      <div className="text-sm font-bold text-white">
                        {currentQ.options[currentQ.answer]}
                      </div>
                    </div>
                    <div className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      <span className="font-bold text-signal">Explicación: </span>
                      {currentQ.explanation}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      <button
                        onClick={() => {
                          setFlashKnown((prev) => ({ ...prev, [currentIdx]: true }));
                          setFlashRevealed(false);
                          setCurrentIdx((i) => (i + 1 < activeQuestions.length ? i + 1 : 0));
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-4 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/30 transition"
                      >
                        <CheckCircle2 className="h-4 w-4" /> Ya la domino (Siguiente)
                      </button>
                      <button
                        onClick={() => {
                          setFlashKnown((prev) => ({ ...prev, [currentIdx]: false }));
                          setFlashRevealed(false);
                          setActiveQuestions((prev) => [...prev, currentQ]);
                          setCurrentIdx((i) => (i + 1 < activeQuestions.length ? i + 1 : 0));
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/15 border border-amber-500/40 px-4 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/25 transition"
                      >
                        <RotateCcw className="h-4 w-4" /> Repasar después (Encolar)
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  onClick={() => {
                    setFlashRevealed(false);
                    setCurrentIdx(Math.max(0, currentIdx - 1));
                  }}
                  disabled={currentIdx === 0}
                  className="flex items-center gap-1.5 rounded-lg border border-ink-700 bg-ink-800 px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white transition disabled:opacity-40"
                >
                  <ArrowLeft className="h-4 w-4" /> Anterior
                </button>
                <button
                  onClick={() => {
                    setFlashRevealed(false);
                    setCurrentIdx(Math.min(activeQuestions.length - 1, currentIdx + 1));
                  }}
                  disabled={currentIdx === activeQuestions.length - 1}
                  className="flex items-center gap-1.5 rounded-lg border border-ink-700 bg-ink-800 px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white transition disabled:opacity-40"
                >
                  Siguiente <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : (
          <div className="rounded-2xl border border-ink-800 bg-ink-900/80 p-6 sm:p-8 space-y-6 shadow-xl backdrop-blur-sm">
            <div className="flex items-center justify-between border-b border-ink-800 pb-3">
              <div className="flex items-center gap-2 text-xs font-mono">
                <span className="text-signal font-bold">
                  Pregunta {currentIdx + 1} de {activeQuestions.length}
                </span>
                <span className="text-slate-600">•</span>
                <span className="text-slate-400">Dominio {currentQ.domain}</span>
              </div>

              {!submitted && (
                <button
                  onClick={() => toggleFlag(currentIdx)}
                  className={`flex items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-semibold transition ${
                    flagged[currentIdx]
                      ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
                      : "border-ink-800 bg-ink-950 text-slate-400 hover:text-white"
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  {flagged[currentIdx] ? "Marcada para revisión" : "Marcar para revisión"}
                </button>
              )}
            </div>

            <div className="text-base sm:text-lg font-bold text-white leading-relaxed whitespace-pre-line">
              {currentQ.question}
            </div>

            <div className="space-y-3">
              {currentQ.options.map((opt, optIdx) => {
                const isSelected = selectedAnswers[currentIdx] === optIdx;
                let style =
                  "border-ink-800 bg-ink-950 text-slate-200 hover:border-signal/50 hover:bg-ink-900";
                if (isSelected) style = "border-signal bg-signal/15 text-white font-bold";

                if (submitted) {
                  if (optIdx === currentQ.answer) {
                    style = "border-emerald-500 bg-emerald-500/20 text-emerald-200 font-bold";
                  } else if (isSelected && optIdx !== currentQ.answer) {
                    style = "border-rose-500 bg-rose-500/20 text-rose-200 line-through";
                  } else {
                    style = "border-ink-900 bg-ink-950/40 text-slate-600 opacity-60";
                  }
                }

                return (
                  <button
                    key={optIdx}
                    onClick={() => handleSelectOption(optIdx)}
                    disabled={submitted}
                    className={`flex items-center justify-between w-full rounded-xl border p-4 text-xs sm:text-sm font-sans transition text-left ${style}`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="font-mono text-signal font-bold mt-0.5">
                        {String.fromCharCode(65 + optIdx)})
                      </span>
                      <span>{opt}</span>
                    </div>

                    {submitted && optIdx === currentQ.answer && (
                      <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 ml-2" />
                    )}
                    {submitted && isSelected && optIdx !== currentQ.answer && (
                      <XCircle className="h-5 w-5 text-rose-400 shrink-0 ml-2" />
                    )}
                  </button>
                );
              })}
            </div>

            {submitted && (
              <div className="rounded-xl border border-ink-700 bg-ink-950 p-5 space-y-2 text-xs">
                <div className="flex items-center gap-2 font-bold text-signal text-sm">
                  <HelpCircle className="h-4 w-4" />
                  Explicación Técnica:
                </div>
                <p className="text-slate-300 font-sans leading-relaxed text-sm">
                  {currentQ.explanation}
                </p>
              </div>
            )}

            <div className="flex items-center justify-between pt-4 border-t border-ink-800">
              <button
                onClick={() => setCurrentIdx(Math.max(0, currentIdx - 1))}
                disabled={currentIdx === 0}
                className="flex items-center gap-1.5 rounded-lg border border-ink-700 bg-ink-800 px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white transition disabled:opacity-40"
              >
                <ArrowLeft className="h-4 w-4" /> Anterior
              </button>

              <button
                onClick={() => setCurrentIdx(Math.min(activeQuestions.length - 1, currentIdx + 1))}
                disabled={currentIdx === activeQuestions.length - 1}
                className="flex items-center gap-1.5 rounded-lg border border-ink-700 bg-ink-800 px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white transition disabled:opacity-40"
              >
                Siguiente <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
          )}

          {submitted && (
            <>
              <div className="print-only border-b border-slate-300 pb-4 mb-4">
                <h2 className="text-xl font-bold text-slate-900">
                  NetworkStudio — Reporte Oficial de Simulacro ({exam.title})
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  Fecha: {new Date().toLocaleString()} · Modalidad: {MODE_META[mode].label} · Puntaje: {calculatedScore}/{exam.maxScore} ({isPassed ? "APROBADO" : "NO APROBADO"})
                </p>
              </div>
              <div className="rounded-2xl border border-ink-800 bg-ink-900/90 p-6 sm:p-8 space-y-6 shadow-xl tabular-nums">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-ink-800 pb-4">
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
                    Resultado Final ({MODE_META[mode].label})
                  </div>
                  <div className="text-3xl font-extrabold text-white mt-1">
                    {calculatedScore} / {exam.maxScore} Puntos
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    Puntaje mínimo de aprobación: {exam.passingScore} • Aciertos: {correctCount}/
                    {activeQuestions.length}
                  </div>
                </div>

                <div
                  className={`rounded-xl px-5 py-2.5 text-sm font-bold uppercase tracking-wider ${
                    isPassed
                      ? "border border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                      : "border border-rose-500/40 bg-rose-500/10 text-rose-300"
                  }`}
                >
                  {isPassed ? "✓ Aprobado (Pass)" : "✗ No Aprobado (Fail)"}
                </div>
              </div>

              <div className="space-y-3">
                <div className="text-xs font-bold text-slate-300">
                  Desglose por Dominios Oficiales ({exam.title}):
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {exam.domains.map((dom) => {
                    const domQuestions = activeQuestions.filter((q) => q.domain === dom.id);
                    const domCorrect = domQuestions.filter(
                      (q) => selectedAnswers[activeQuestions.indexOf(q)] === q.answer
                    ).length;
                    const domPct =
                      domQuestions.length > 0
                        ? Math.round((domCorrect / domQuestions.length) * 100)
                        : 0;

                    return (
                      <div
                        key={dom.id}
                        className="rounded-lg border border-ink-800 bg-ink-950 p-3 space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-white">
                            {dom.id} {dom.name}
                          </span>
                          <span className="font-mono font-bold text-signal">{domPct}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-ink-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              domPct >= 80 ? "bg-emerald-400" : "bg-amber-400"
                            }`}
                            style={{ width: `${domPct}%` }}
                          />
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          {domCorrect}/{domQuestions.length} correctas (Ponderación: {dom.weight}%)
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {activeQuestions.some((q, idx) => selectedAnswers[idx] !== q.answer) && (
                <div className="print-only space-y-3 pt-4 border-t border-slate-300">
                  <h3 className="text-sm font-bold text-slate-900">
                    Revisión de Preguntas Incorrectas o Sin Responder
                  </h3>
                  <div className="space-y-2.5 text-xs">
                    {activeQuestions.map((q, idx) => {
                      const chosen = selectedAnswers[idx];
                      if (chosen === q.answer) return null;
                      return (
                        <div key={q.id || idx} className="border border-slate-300 rounded-lg p-3 space-y-1">
                          <div className="font-bold text-slate-900">
                            {idx + 1}. [{q.domain}] {q.question}
                          </div>
                          <div className="text-rose-700">
                            Tu respuesta: {chosen !== undefined ? q.options[chosen] : "Sin responder"}
                          </div>
                          <div className="text-emerald-700 font-semibold">
                            Correcta: {q.options[q.answer]}
                          </div>
                          <div className="text-slate-600">{q.explanation}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
            </>
          )}

          {/* Historial de intentos */}
          {history.length > 0 && (
            <div className="no-print noc-panel rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-signal">
                <History className="h-4 w-4" />
                Historial de Simulacros Recientes
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="py-2 pr-3">Puntaje</th>
                      <th className="py-2 pr-3">Precisión</th>
                      <th className="py-2 pr-3">Resultado</th>
                      <th className="py-2 pr-3">Duración</th>
                      <th className="py-2">Fecha</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {history.map((h) => (
                      <tr key={h.id} className="text-slate-300">
                        <td className="py-2 pr-3 font-bold text-white">
                          {h.score}/{h.max_score}
                        </td>
                        <td className="py-2 pr-3 text-signal">{Math.round(h.percentage)}%</td>
                        <td className="py-2 pr-3">
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                              h.passed
                                ? "bg-emerald-500/15 text-emerald-300"
                                : "bg-rose-500/15 text-rose-300"
                            }`}
                          >
                            {h.passed ? "PASS" : "FAIL"}
                          </span>
                        </td>
                        <td className="py-2 pr-3 text-slate-400">{formatTime(h.time_spent_seconds)}</td>
                        <td className="py-2 text-slate-500">
                          {new Date(h.created_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-ink-800 bg-ink-900 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-6 w-6 text-amber-400 shrink-0" />
              <h3 className="text-lg font-bold text-white">¿Finalizar el Examen?</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Has respondido {Object.keys(selectedAnswers).length} de {activeQuestions.length} preguntas.
              Una vez finalizado, se calculará tu puntaje sobre 1000 puntos y podrás revisar todas las explicaciones técnicas.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="rounded-lg border border-ink-700 bg-ink-800 px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white"
              >
                Continuar Respondiendo
              </button>
              <button
                onClick={handleSubmitExam}
                className="rounded-lg bg-signal px-5 py-2 text-xs font-bold text-ink-950 hover:bg-signal-dim shadow-glow"
              >
                Sí, Finalizar y Calificar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

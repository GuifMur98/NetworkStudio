"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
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
  Pause,
  Play,
  Shuffle,
  Keyboard,
} from "lucide-react";
import { Badge, Button, EmptyState, Modal, Panel, SelectInput } from "@/components/ui";
import { notifyToast } from "@/lib/toast";

export interface ExamQuestion {
  id: number;
  domain: string;
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface ExamData {
  id?: string;
  title: string;
  description: string;
  durationMinutes: number;
  passingScore: number;
  maxScore: number;
  domains: { id: string; name: string; weight: number }[];
  questions: ExamQuestion[];
}

export interface PastAttempt {
  id: number;
  exam_id?: string;
  score: number;
  max_score: number;
  percentage: number;
  passed: number;
  time_spent_seconds: number;
  created_at: string;
}

export type ExamMode = "15" | "30" | "40" | "60" | "90";
export type ReviewFilter = "all" | "incorrect" | "flagged";

export const MODE_META: Record<ExamMode, { count: number; mins: number; label: string }> = {
  "15": { count: 15, mins: 25, label: "Rápido (15P · 25 min)" },
  "30": { count: 30, mins: 45, label: "Intermedio (30P · 45 min)" },
  "40": { count: 40, mins: 60, label: "Extendido (40P · 60 min)" },
  "60": { count: 60, mins: 90, label: "Track Completo (60P · 90 min)" },
  "90": { count: 90, mins: 120, label: "Banco Maestro (90P · 120 min)" },
};

export const BANK_LABELS: { id: string; label: string }[] = [
  { id: "ccna", label: "CCNA 200-301" },
  { id: "ccnp", label: "CCNP ENCOR/SPCOR" },
  { id: "fortigate", label: "FortiGate" },
  { id: "ccna-security", label: "CCNA Security" },
  { id: "linux-rhcsa", label: "Linux RHCSA" },
  { id: "kali-linux", label: "Kali Linux" },
];

export function resolveBankId(
  rawBank: string | undefined,
  allBanks: Record<string, ExamData>
): string {
  if (rawBank && Object.prototype.hasOwnProperty.call(allBanks, rawBank) && allBanks[rawBank]) {
    return rawBank;
  }
  return "ccna";
}

export function getAvailableModes(questionCount: number): ExamMode[] {
  if (questionCount >= 90) return ["15", "30", "60", "90"];
  if (questionCount >= 60) return ["15", "30", "60"];
  if (questionCount >= 40) return ["15", "30", "40"];
  if (questionCount >= 30) return ["15", "30"];
  return ["15"];
}

export function clampModeForBank(desiredMode: ExamMode, questionCount: number): ExamMode {
  const available = getAvailableModes(questionCount);
  if (available.includes(desiredMode)) return desiredMode;
  return available[available.length - 1] ?? "15";
}

export function getDomainFilteredPool(
  questions: ExamQuestion[],
  domainId: string
): ExamQuestion[] {
  if (domainId === "ALL") return questions;
  return questions.filter((q) => q.domain === domainId);
}

export function computeDurationSeconds(
  mode: ExamMode,
  selectedDomain: string,
  questionCount: number
): number {
  if (selectedDomain !== "ALL") {
    return Math.max(5, Math.ceil(Math.max(1, questionCount) * 1.5)) * 60;
  }
  return MODE_META[mode].mins * 60;
}

export function getDeterministicInitialQuestions(
  questions: ExamQuestion[],
  count = 15
): ExamQuestion[] {
  return questions.slice(0, Math.min(count, questions.length));
}

export function enqueueFlashcardReview(queue: number[], qIdx: number): number[] {
  return [...queue.filter((idx) => idx !== qIdx), qIdx];
}

export function removeFromFlashQueue(queue: number[], qIdx: number): number[] {
  return queue.filter((idx) => idx !== qIdx);
}

export function attemptMatchesBank(examId: string | undefined, targetBankId: string): boolean {
  if (!examId) return false;
  return examId === targetBankId || examId.startsWith(`${targetBankId}-practice`);
}

export function formatExamAttemptBadge(examId: string | undefined): string {
  if (!examId) return "CCNA";
  const matched = BANK_LABELS.find(
    (b) => examId === b.id || examId.startsWith(`${b.id}-practice`)
  );
  const modeMatch = examId.match(/-(\d+q)$/i);
  const modeLabel = modeMatch ? ` · ${modeMatch[1].toUpperCase().replace("Q", "P")}` : "";
  if (matched) return `${matched.label}${modeLabel}`;
  return examId;
}

export function computeExamResults(
  activeQuestions: ExamQuestion[],
  selectedAnswers: Record<number, number>,
  exam: Pick<ExamData, "domains" | "passingScore" | "maxScore">
) {
  let correctCount = 0;
  const domainMap = new Map<string, { correct: number; total: number }>();

  for (const dom of exam.domains) {
    domainMap.set(dom.id, { correct: 0, total: 0 });
  }

  activeQuestions.forEach((q, idx) => {
    const entry = domainMap.get(q.domain) || { correct: 0, total: 0 };
    entry.total++;
    if (selectedAnswers[idx] === q.answer) {
      correctCount++;
      entry.correct++;
    }
    domainMap.set(q.domain, entry);
  });

  const totalQ = Math.max(1, activeQuestions.length);
  const score = Math.round(300 + (correctCount / totalQ) * 700);
  const passed = score >= exam.passingScore;

  const domainScores: Record<string, number> = {};
  domainMap.forEach((stats, dId) => {
    domainScores[dId] = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0;
  });

  const domainBreakdown = exam.domains.map((dom) => {
    const stats = domainMap.get(dom.id) || { correct: 0, total: 0 };
    const pct = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0;
    return {
      id: dom.id,
      name: dom.name,
      weight: dom.weight,
      total: stats.total,
      correct: stats.correct,
      pct,
    };
  });

  return {
    correctCount,
    score,
    passed,
    domainScores,
    domainBreakdown,
  };
}

export function selectQuestionsForMode(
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
  initialBank,
}: {
  exam: ExamData;
  trackExams?: Record<string, ExamData>;
  initialBank?: string;
}) {
  const allBanks = useMemo<Record<string, ExamData>>(
    () => ({ ccna: ccnaExam, ...trackExams }),
    [ccnaExam, trackExams]
  );

  const initialBankId = resolveBankId(initialBank, allBanks);
  const initialExam = allBanks[initialBankId] || ccnaExam;
  const initialDuration = computeDurationSeconds(
    "15",
    "ALL",
    Math.min(15, initialExam.questions.length)
  );

  const [bankId, setBankId] = useState<string>(initialBankId);
  const exam = allBanks[bankId] || ccnaExam;
  const availableModes = getAvailableModes(exam.questions.length);

  const [mode, setMode] = useState<ExamMode>("15");
  const [studyMode, setStudyMode] = useState<"exam" | "flashcards">("exam");
  const [selectedDomain, setSelectedDomain] = useState<string>("ALL");
  const [flashRevealed, setFlashRevealed] = useState(false);
  const [flashKnown, setFlashKnown] = useState<Record<number, boolean>>({});
  const [flashQueue, setFlashQueue] = useState<number[]>([]);
  const [activeQuestions, setActiveQuestions] = useState<ExamQuestion[]>(() =>
    getDeterministicInitialQuestions(initialExam.questions, 15)
  );
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [flagged, setFlagged] = useState<Record<number, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>("all");
  const [timeLeft, setTimeLeft] = useState(initialDuration);
  const [timerActive, setTimerActive] = useState(true);
  const [paused, setPaused] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [history, setHistory] = useState<PastAttempt[]>([]);
  const [historyFilter, setHistoryFilter] = useState<"current" | "all">("current");

  const timeLeftRef = useRef<number>(initialDuration);
  const totalDurationRef = useRef<number>(initialDuration);
  const submittedRef = useRef<boolean>(false);
  const prevInitialBankRef = useRef<string | undefined>(initialBank);
  const questionPaneRef = useRef<HTMLDivElement | null>(null);

  const loadHistory = useCallback(() => {
    fetch("/api/progress")
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((d) => {
        if (Array.isArray(d.recentExams)) setHistory(d.recentExams);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const startMode = useCallback(
    (
      nextMode: ExamMode,
      targetExam: ExamData = exam,
      nextDomain: string = selectedDomain
    ) => {
      const clampedMode = clampModeForBank(nextMode, targetExam.questions.length);
      const meta = MODE_META[clampedMode];
      const pool = getDomainFilteredPool(targetExam.questions, nextDomain);
      const count = nextDomain === "ALL" ? Math.min(meta.count, pool.length) : pool.length;
      const duration = computeDurationSeconds(clampedMode, nextDomain, count);

      submittedRef.current = false;
      timeLeftRef.current = duration;
      totalDurationRef.current = duration;

      setMode(clampedMode);
      setActiveQuestions(
        selectQuestionsForMode(pool, Math.max(1, count), targetExam.domains)
      );
      setSelectedAnswers({});
      setFlagged({});
      setFlashKnown({});
      setFlashQueue([]);
      setFlashRevealed(false);
      setSubmitted(false);
      setReviewFilter("all");
      setCurrentIdx(0);
      setTimeLeft(duration);
      setPaused(false);
      setTimerActive(true);
    },
    [exam, selectedDomain]
  );

  const switchBank = useCallback(
    (nextId: string) => {
      const nextExam = allBanks[nextId];
      if (!nextExam) return;
      const clamped = clampModeForBank(mode, nextExam.questions.length);
      setBankId(nextId);
      setSelectedDomain("ALL");
      startMode(clamped, nextExam, "ALL");
    },
    [allBanks, mode, startMode]
  );

  useEffect(() => {
    if (prevInitialBankRef.current !== initialBank) {
      prevInitialBankRef.current = initialBank;
      const resolved = resolveBankId(initialBank, allBanks);
      if (resolved !== bankId) {
        switchBank(resolved);
      }
    }
  }, [initialBank, allBanks, bankId, switchBank]);

  const switchDomain = (nextDomain: string) => {
    setSelectedDomain(nextDomain);
    startMode(mode, exam, nextDomain);
  };

  const handleSubmitExam = useCallback(async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;

    setSubmitted(true);
    setTimerActive(false);
    setPaused(false);
    setShowConfirmModal(false);
    setReviewFilter("all");

    const results = computeExamResults(activeQuestions, selectedAnswers, exam);
    const timeSpent = Math.max(0, totalDurationRef.current - timeLeftRef.current);

    try {
      const res = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "exam",
          payload: {
            examSlug: `${bankId}-practice-${mode}q`,
            score: results.score,
            maxScore: exam.maxScore,
            passed: results.passed,
            timeSeconds: timeSpent,
            domainScores: results.domainScores,
          },
        }),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      loadHistory();
      window.dispatchEvent(new Event("ns:progress-updated"));
    } catch (e) {
      console.error("Error saving exam result:", e);
      notifyToast("No se pudo guardar el resultado del simulacro en el historial.", "error");
    }
  }, [activeQuestions, bankId, exam, loadHistory, mode, selectedAnswers]);

  const handleSubmitExamRef = useRef(handleSubmitExam);
  useEffect(() => {
    handleSubmitExamRef.current = handleSubmitExam;
  }, [handleSubmitExam]);

  useEffect(() => {
    if (!timerActive || paused || submitted || studyMode !== "exam") return;

    const timer = setInterval(() => {
      const next = timeLeftRef.current - 1;
      if (next <= 0) {
        timeLeftRef.current = 0;
        setTimeLeft(0);
        clearInterval(timer);
        handleSubmitExamRef.current();
        return;
      }
      timeLeftRef.current = next;
      setTimeLeft(next);
    }, 1000);

    return () => clearInterval(timer);
  }, [timerActive, paused, submitted, studyMode]);

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${mins.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const currentQ = activeQuestions[currentIdx] || exam.questions[0];

  const handleSelectOption = useCallback(
    (optIdx: number) => {
      if (submitted) return;
      setSelectedAnswers((prev) => ({ ...prev, [currentIdx]: optIdx }));
    },
    [currentIdx, submitted]
  );

  const toggleFlag = useCallback((qIdx: number) => {
    setFlagged((prev) => ({ ...prev, [qIdx]: !prev[qIdx] }));
  }, []);

  const handleRestart = () => {
    startMode(mode);
  };

  const jumpToQuestion = (idx: number) => {
    setCurrentIdx(idx);
    setFlashRevealed(false);
    questionPaneRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showConfirmModal) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          target.isContentEditable
        ) {
          return;
        }
      }

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setFlashRevealed(false);
        setCurrentIdx((prev) => Math.max(0, prev - 1));
        return;
      }

      if (e.key === "ArrowRight") {
        e.preventDefault();
        setFlashRevealed(false);
        setCurrentIdx((prev) => Math.min(activeQuestions.length - 1, prev + 1));
        return;
      }

      if (studyMode === "exam" && !submitted) {
        const lower = e.key.toLowerCase();
        if (lower === "f") {
          e.preventDefault();
          toggleFlag(currentIdx);
          return;
        }
        const keyMap: Record<string, number> = {
          "1": 0,
          "2": 1,
          "3": 2,
          "4": 3,
          a: 0,
          b: 1,
          c: 2,
          d: 3,
        };
        if (Object.prototype.hasOwnProperty.call(keyMap, lower)) {
          const optIdx = keyMap[lower];
          if (currentQ && optIdx < currentQ.options.length) {
            e.preventDefault();
            handleSelectOption(optIdx);
          }
        }
        return;
      }

      if (studyMode === "flashcards") {
        const isInteractiveTarget =
          target && (target.tagName === "BUTTON" || target.tagName === "A");
        if (!isInteractiveTarget && (e.key === " " || e.key === "Enter")) {
          e.preventDefault();
          setFlashRevealed((prev) => !prev);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    activeQuestions.length,
    currentIdx,
    currentQ,
    handleSelectOption,
    showConfirmModal,
    studyMode,
    submitted,
    toggleFlag,
  ]);

  const results = useMemo(
    () => computeExamResults(activeQuestions, selectedAnswers, exam),
    [activeQuestions, selectedAnswers, exam]
  );

  const incorrectIndices = useMemo(() => {
    const out: number[] = [];
    activeQuestions.forEach((q, idx) => {
      if (selectedAnswers[idx] !== q.answer) out.push(idx);
    });
    return out;
  }, [activeQuestions, selectedAnswers]);

  const flaggedIndices = useMemo(() => {
    const out: number[] = [];
    activeQuestions.forEach((_, idx) => {
      if (flagged[idx]) out.push(idx);
    });
    return out;
  }, [activeQuestions, flagged]);

  const visibleNavigatorIndices = useMemo(() => {
    if (!submitted || reviewFilter === "all") {
      return activeQuestions.map((_, idx) => idx);
    }
    if (reviewFilter === "incorrect") return incorrectIndices;
    return flaggedIndices;
  }, [activeQuestions, flaggedIndices, incorrectIndices, reviewFilter, submitted]);

  const applyReviewFilter = (nextFilter: ReviewFilter) => {
    setReviewFilter(nextFilter);
    const matching =
      nextFilter === "all"
        ? activeQuestions.map((_, idx) => idx)
        : nextFilter === "incorrect"
          ? incorrectIndices
          : flaggedIndices;
    if (matching.length > 0 && !matching.includes(currentIdx)) {
      setCurrentIdx(matching[0]);
    }
  };

  const sessionSummaryLabel =
    selectedDomain !== "ALL"
      ? `Dominio ${selectedDomain} (${activeQuestions.length}P)`
      : MODE_META[mode].label;

  const filteredHistory = useMemo(() => {
    if (historyFilter === "all") return history;
    return history.filter((h) => attemptMatchesBank(h.exam_id, bankId));
  }, [bankId, history, historyFilter]);

  const currentBankLabel =
    BANK_LABELS.find((b) => b.id === bankId)?.label || exam.title;

  return (
    <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8 space-y-6">
      {/* Bank Selector Tabs */}
      <div className="flex flex-wrap gap-2 print:hidden">
        {BANK_LABELS.filter((b) => !!allBanks[b.id]).map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => switchBank(b.id)}
            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors duration-150 ease-[var(--ease-out)] ${
              bankId === b.id
                ? "border-signal/60 bg-signal/15 text-signal shadow-glow"
                : "border-slate-800 bg-[#070b14] text-slate-300 hover:border-slate-600 hover:text-white"
            }`}
          >
            {b.label}{" "}
            <span className="ml-1 font-mono text-[10px] tabular-nums text-slate-300">
              ({allBanks[b.id].questions.length}P)
            </span>
          </button>
        ))}
      </div>

      {/* Top Exam Bar */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 border-b border-ink-800 pb-4">
        <div>
          <Badge tone="signal">
            <Award className="h-3.5 w-3.5" />
            Simulador Oficial · Banco de {exam.questions.length} preguntas
          </Badge>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-2">
            {exam.title}
          </h1>
        </div>

        {/* Mode selector + Domain Filter + Flashcards + Timer + Submit */}
        <div className="flex flex-wrap items-center gap-2.5 print:hidden">
          <div className="flex rounded-xl border border-slate-700 bg-[#05080f] p-1 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setStudyMode("exam")}
              className={`rounded-lg px-2.5 py-1.5 whitespace-nowrap transition-colors duration-150 ease-[var(--ease-out)] ${
                studyMode === "exam"
                  ? "bg-signal text-ink-950 font-bold"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Simulacro
            </button>
            <button
              type="button"
              onClick={() => {
                setStudyMode("flashcards");
                setFlashRevealed(false);
              }}
              className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 whitespace-nowrap transition-colors duration-150 ease-[var(--ease-out)] ${
                studyMode === "flashcards"
                  ? "bg-signal text-ink-950 font-bold"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Layers className="h-3 w-3" /> Tarjetas
            </button>
          </div>

          <div className="relative flex items-center">
            <Filter className="h-3.5 w-3.5 text-signal pointer-events-none absolute left-3 z-10" />
            <SelectInput
              value={selectedDomain}
              onChange={(e) => switchDomain(e.target.value)}
              controlSize="sm"
              className="w-auto max-w-[220px] pl-8"
              aria-label="Filtrar por dominio"
            >
              <option value="ALL">Todos los dominios ({exam.questions.length})</option>
              {exam.domains.map((dom) => (
                <option key={dom.id} value={dom.id}>
                  {dom.id} · {dom.name.slice(0, 28)}
                </option>
              ))}
            </SelectInput>
          </div>

          {studyMode === "exam" && selectedDomain === "ALL" && (
            <div className="flex rounded-xl border border-slate-700 bg-[#05080f] p-1 text-[11px] font-semibold tabular-nums">
              {availableModes.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => startMode(m)}
                  className={`rounded-lg px-2.5 py-1.5 whitespace-nowrap transition-colors duration-150 ease-[var(--ease-out)] ${
                    mode === m
                      ? "bg-signal text-ink-950 font-bold"
                      : "text-slate-300 hover:text-white"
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
                className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 font-mono text-sm font-bold tabular-nums shadow-sm ${
                  submitted
                    ? "border-slate-800 bg-[#05080f] text-slate-300"
                    : paused
                      ? "border-amber-500/45 bg-amber-950/25 text-amber-300"
                      : timeLeft < 300
                        ? "border-rose-500/45 bg-rose-950/30 text-rose-300"
                        : "border-slate-800 bg-[#05080f] text-signal"
                }`}
              >
                <Clock className="h-4 w-4 shrink-0" />
                <span>{submitted ? "00:00" : formatTime(timeLeft)}</span>
                {paused && !submitted && (
                  <Badge tone="warning" className="ml-0.5">
                    Pausado
                  </Badge>
                )}
              </div>

              {!submitted && (
                <>
                  <Button
                    variant={paused ? "warning" : "outline"}
                    size="sm"
                    onClick={() => setPaused((p) => !p)}
                    aria-pressed={paused}
                    aria-label={paused ? "Reanudar temporizador" : "Pausar temporizador"}
                    className="whitespace-nowrap"
                  >
                    {paused ? (
                      <>
                        <Play className="h-3.5 w-3.5" /> Reanudar
                      </>
                    ) : (
                      <>
                        <Pause className="h-3.5 w-3.5" /> Pausar
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleRestart}
                    title="Generar nuevo set aleatorio"
                    className="whitespace-nowrap"
                  >
                    <Shuffle className="h-3.5 w-3.5" /> Mezclar
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setShowConfirmModal(true)}
                    className="whitespace-nowrap"
                  >
                    Finalizar y Calificar
                  </Button>
                </>
              )}

              {submitted && (
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.print()}
                    className="whitespace-nowrap"
                  >
                    <Printer className="h-4 w-4 text-signal" />
                    PDF / Imprimir
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleRestart}
                    className="whitespace-nowrap"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Nuevo Intento Aleatorio
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Main Grid (Question pane first on mobile, sidebar first on lg+) */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Navigator Sidebar */}
        <Panel className="no-print order-2 lg:order-1 lg:col-span-1 p-5 space-y-4 self-start">
          <div className="flex items-center justify-between border-b border-ink-800 pb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Preguntas ({activeQuestions.length})
            </h3>
            <span className="text-xs font-mono tabular-nums text-signal">
              {studyMode === "flashcards"
                ? `${Object.values(flashKnown).filter(Boolean).length}/${activeQuestions.length}`
                : `${Object.keys(selectedAnswers).length}/${activeQuestions.length}`}
            </span>
          </div>

          {submitted && studyMode === "exam" && (
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtro de revisión">
              {(
                [
                  { id: "all", label: `Todas (${activeQuestions.length})` },
                  { id: "incorrect", label: `Incorrectas (${incorrectIndices.length})` },
                  { id: "flagged", label: `Marcadas (${flaggedIndices.length})` },
                ] as { id: ReviewFilter; label: string }[]
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => applyReviewFilter(f.id)}
                  className={`rounded-lg border px-2.5 py-1 font-mono text-[10px] font-semibold tabular-nums whitespace-nowrap transition-colors duration-150 ${
                    reviewFilter === f.id
                      ? "border-signal/60 bg-signal/15 text-signal"
                      : "border-slate-800 bg-[#05080f] text-slate-300 hover:border-slate-600 hover:text-white"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}

          {visibleNavigatorIndices.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-[#05080f] p-4 text-center space-y-2">
              <p className="text-xs text-slate-300">
                No hay preguntas en el filtro{" "}
                <span className="font-semibold text-white">
                  {reviewFilter === "incorrect" ? "Incorrectas" : "Marcadas"}
                </span>
                .
              </p>
              <Button variant="outline" size="xs" onClick={() => applyReviewFilter("all")}>
                Ver todas
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-5 gap-2 font-mono text-xs tabular-nums max-h-72 overflow-y-auto pr-1">
              {visibleNavigatorIndices.map((idx) => {
                const q = activeQuestions[idx];
                const isAnswered = selectedAnswers[idx] !== undefined;
                const isFlagged = flagged[idx];
                const isCurrent = currentIdx === idx;
                const isQueuedFlash = studyMode === "flashcards" && flashQueue.includes(idx);
                const isKnownFlash = studyMode === "flashcards" && flashKnown[idx] === true;

                let btnStyle = "border-ink-800 bg-ink-950 text-slate-300";
                if (studyMode === "flashcards") {
                  if (isKnownFlash) btnStyle = "border-emerald-500/60 bg-emerald-500/15 text-emerald-300 font-bold";
                  if (isQueuedFlash) btnStyle = "border-amber-500/60 bg-amber-500/20 text-amber-300 font-bold";
                } else {
                  if (isAnswered) btnStyle = "border-signal/50 bg-signal/15 text-signal font-bold";
                  if (isFlagged) btnStyle = "border-amber-500/60 bg-amber-500/20 text-amber-300 font-bold";
                  if (submitted) {
                    const correct = selectedAnswers[idx] === q.answer;
                    btnStyle = correct
                      ? "border-emerald-500 bg-emerald-500/20 text-emerald-300 font-bold"
                      : "border-rose-500 bg-rose-500/20 text-rose-300 font-bold";
                  }
                }
                if (isCurrent) btnStyle += " ring-2 ring-signal";

                return (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Pregunta ${idx + 1}${isFlagged ? " (marcada)" : ""}${isAnswered ? " (respondida)" : ""}`}
                    aria-current={isCurrent ? "step" : undefined}
                    onClick={() => jumpToQuestion(idx)}
                    className={`relative flex h-9 w-9 items-center justify-center rounded-lg border transition-colors duration-150 ${btnStyle}`}
                  >
                    {idx + 1}
                    {((isFlagged && !submitted && studyMode === "exam") || isQueuedFlash) && (
                      <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-amber-400" />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          <div className="pt-2 border-t border-ink-800/80 space-y-1.5 text-[11px] text-slate-300">
            {studyMode === "flashcards" ? (
              <>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded bg-emerald-500/30 border border-emerald-400" />
                  <span>Dominada</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded bg-amber-500/30 border border-amber-400" />
                  <span>En cola de repaso ({flashQueue.length})</span>
                </div>
              </>
            ) : (
              <>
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
              </>
            )}
          </div>
        </Panel>

        {/* Question Area / Flashcards Mode */}
        <div ref={questionPaneRef} className="order-1 lg:order-2 lg:col-span-3 space-y-6">
          {studyMode === "flashcards" ? (
            <Panel className="p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-800 pb-3">
                <div className="flex items-center gap-2 text-xs font-mono tabular-nums">
                  <span className="text-amber-300 font-bold">
                    Tarjeta {currentIdx + 1} de {activeQuestions.length}
                  </span>
                  <span className="text-slate-500">•</span>
                  <span className="text-slate-300">Dominio {currentQ.domain}</span>
                </div>
                <div className="flex items-center gap-2">
                  {flashQueue.length > 0 && (
                    <Button
                      variant="warning"
                      size="xs"
                      onClick={() => jumpToQuestion(flashQueue[0])}
                      className="whitespace-nowrap tabular-nums"
                    >
                      Cola de repaso ({flashQueue.length})
                    </Button>
                  )}
                  <Badge tone="success" className="tabular-nums">
                    Dominadas: {Object.values(flashKnown).filter(Boolean).length}/{activeQuestions.length}
                  </Badge>
                </div>
              </div>

              <Panel variant="well" className="p-6 space-y-4">
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Pregunta de estudio activo
                </div>
                <div className="text-base sm:text-lg font-bold text-white leading-relaxed whitespace-pre-line">
                  {currentQ.question}
                </div>

                {!flashRevealed ? (
                  <Button
                    variant="warning"
                    size="md"
                    onClick={() => setFlashRevealed(true)}
                    className="bg-amber-400 !text-ink-950 hover:bg-amber-300 border-transparent whitespace-nowrap"
                  >
                    <Eye className="h-4 w-4" />
                    Revelar Respuesta y Explicación
                  </Button>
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
                    <div className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                      <span className="font-bold text-signal">Explicación: </span>
                      {currentQ.explanation}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          const nextQueue = removeFromFlashQueue(flashQueue, currentIdx);
                          setFlashKnown((prev) => ({ ...prev, [currentIdx]: true }));
                          setFlashQueue(nextQueue);
                          setFlashRevealed(false);
                          if (currentIdx + 1 < activeQuestions.length) {
                            setCurrentIdx(currentIdx + 1);
                          } else if (nextQueue.length > 0) {
                            setCurrentIdx(nextQueue[0]);
                          } else {
                            setCurrentIdx(0);
                          }
                        }}
                        className="border-emerald-500/40 bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 whitespace-nowrap"
                      >
                        <CheckCircle2 className="h-4 w-4" /> Ya la domino (Siguiente)
                      </Button>
                      <Button
                        variant="warning"
                        size="sm"
                        onClick={() => {
                          const nextQueue = enqueueFlashcardReview(flashQueue, currentIdx);
                          setFlashKnown((prev) => ({ ...prev, [currentIdx]: false }));
                          setFlashQueue(nextQueue);
                          setFlashRevealed(false);
                          if (currentIdx + 1 < activeQuestions.length) {
                            setCurrentIdx(currentIdx + 1);
                          } else {
                            const nextTarget =
                              nextQueue.find((idx) => idx !== currentIdx) ?? nextQueue[0];
                            if (typeof nextTarget === "number") {
                              setCurrentIdx(nextTarget);
                            }
                          }
                        }}
                        className="whitespace-nowrap"
                      >
                        <RotateCcw className="h-4 w-4" /> Repasar después (Encolar)
                      </Button>
                    </div>
                  </div>
                )}
              </Panel>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setFlashRevealed(false);
                    setCurrentIdx(Math.max(0, currentIdx - 1));
                  }}
                  disabled={currentIdx === 0}
                  className="whitespace-nowrap"
                >
                  <ArrowLeft className="h-4 w-4" /> Anterior
                </Button>
                <span className="hidden sm:inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-400">
                  <Keyboard className="h-3.5 w-3.5 text-signal" />
                  ←/→ Navegar · Espacio Revelar
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setFlashRevealed(false);
                    setCurrentIdx(Math.min(activeQuestions.length - 1, currentIdx + 1));
                  }}
                  disabled={currentIdx === activeQuestions.length - 1}
                  className="whitespace-nowrap"
                >
                  Siguiente <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </Panel>
          ) : (
            <Panel className="p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-800 pb-3">
                <div className="flex items-center gap-2 text-xs font-mono tabular-nums">
                  <span className="text-signal font-bold">
                    Pregunta {currentIdx + 1} de {activeQuestions.length}
                  </span>
                  <span className="text-slate-500">•</span>
                  <span className="text-slate-300">Dominio {currentQ.domain}</span>
                  {paused && !submitted && (
                    <Badge tone="warning" className="ml-1">
                      Temporizador en pausa
                    </Badge>
                  )}
                </div>

                {!submitted && (
                  <Button
                    variant={flagged[currentIdx] ? "warning" : "outline"}
                    size="xs"
                    onClick={() => toggleFlag(currentIdx)}
                    className="whitespace-nowrap"
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    {flagged[currentIdx] ? "Marcada para revisión" : "Marcar para revisión"}
                  </Button>
                )}
              </div>

              <div className="text-base sm:text-lg font-bold text-white leading-relaxed whitespace-pre-line">
                {currentQ.question}
              </div>

              <div className="space-y-3">
                {currentQ.options.map((opt, optIdx) => {
                  const isSelected = selectedAnswers[currentIdx] === optIdx;
                  let style =
                    "border-ink-800 bg-[#05080f] text-slate-200 hover:border-signal/50 hover:bg-ink-900";
                  if (isSelected) style = "border-signal bg-signal/15 text-white font-bold";

                  if (submitted) {
                    if (optIdx === currentQ.answer) {
                      style = "border-emerald-500 bg-emerald-500/20 text-emerald-200 font-bold";
                    } else if (isSelected && optIdx !== currentQ.answer) {
                      style = "border-rose-500 bg-rose-500/20 text-rose-200 line-through";
                    } else {
                      style = "border-slate-800/80 bg-[#05080f]/80 text-slate-300";
                    }
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => handleSelectOption(optIdx)}
                      disabled={submitted}
                      className={`flex items-center justify-between w-full rounded-xl border p-4 text-xs sm:text-sm font-sans transition-colors duration-150 ease-[var(--ease-out)] text-left ${style}`}
                    >
                      <div className="flex items-start gap-3">
                        <span className="font-mono text-signal font-bold mt-0.5 tabular-nums">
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
                <Panel variant="well" className="p-5 space-y-2 text-xs">
                  <div className="flex items-center gap-2 font-bold text-signal text-sm">
                    <HelpCircle className="h-4 w-4" />
                    Explicación Técnica:
                  </div>
                  <p className="text-slate-200 font-sans leading-relaxed text-sm">
                    {currentQ.explanation}
                  </p>
                </Panel>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-ink-800">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentIdx(Math.max(0, currentIdx - 1))}
                  disabled={currentIdx === 0}
                  className="whitespace-nowrap"
                >
                  <ArrowLeft className="h-4 w-4" /> Anterior
                </Button>

                <span className="hidden md:inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-400">
                  <Keyboard className="h-3.5 w-3.5 text-signal" />
                  ←/→ Navegar {!submitted && "· 1-4 / A-D Responder · F Marcar"}
                </span>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setCurrentIdx(Math.min(activeQuestions.length - 1, currentIdx + 1))
                  }
                  disabled={currentIdx === activeQuestions.length - 1}
                  className="whitespace-nowrap"
                >
                  Siguiente <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </Panel>
          )}

          {submitted && (
            <>
              <div className="print-only border-b border-slate-300 pb-4 mb-4">
                <h2 className="text-xl font-bold text-slate-900">
                  NetworkStudio — Reporte Oficial de Simulacro ({exam.title})
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  Fecha: {new Date().toLocaleString()} · Modalidad: {sessionSummaryLabel} · Puntaje:{" "}
                  {results.score}/{exam.maxScore} ({results.passed ? "APROBADO" : "NO APROBADO"})
                </p>
              </div>

              <Panel className="p-6 sm:p-8 space-y-6 tabular-nums">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-ink-800 pb-4">
                  <div>
                    <div className="text-xs font-mono uppercase tracking-wider text-slate-300">
                      Resultado Final ({sessionSummaryLabel})
                    </div>
                    <div className="font-display text-3xl font-extrabold text-white mt-1 tabular-nums">
                      {results.score} / {exam.maxScore} Puntos
                    </div>
                    <div className="text-xs text-slate-300 mt-1 tabular-nums">
                      Puntaje mínimo de aprobación: {exam.passingScore} · Aciertos:{" "}
                      {results.correctCount}/{activeQuestions.length}
                    </div>
                  </div>

                  <Badge
                    tone={results.passed ? "success" : "danger"}
                    className="px-4 py-2 text-xs font-bold uppercase tracking-wider"
                  >
                    {results.passed ? "✓ Aprobado (Pass)" : "✗ No Aprobado (Fail)"}
                  </Badge>
                </div>

                <div className="space-y-3">
                  <div className="text-xs font-bold text-slate-200">
                    Desglose por Dominios Oficiales ({exam.title}):
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {results.domainBreakdown.map((dom) => (
                      <Panel key={dom.id} variant="well" className="p-3.5 space-y-1.5">
                        <div className="flex items-center justify-between text-xs gap-2">
                          <span className="font-bold text-white">
                            {dom.id} {dom.name}
                          </span>
                          <span className="font-mono font-bold text-signal tabular-nums">
                            {dom.pct}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-ink-800 overflow-hidden">
                          <div
                            className={`h-full w-full origin-left rounded-full transition-transform duration-300 ease-[var(--ease-out)] ${
                              dom.pct >= 80 ? "bg-emerald-400" : "bg-amber-400"
                            }`}
                            style={{
                              transform: `scaleX(${Math.max(0, Math.min(1, dom.pct / 100))})`,
                            }}
                          />
                        </div>
                        <div className="text-[11px] text-slate-300 font-mono tabular-nums">
                          {dom.correct}/{dom.total} correctas (Ponderación: {dom.weight}%)
                        </div>
                      </Panel>
                    ))}
                  </div>
                </div>

                {/* Quick jump list for incorrect / unanswered questions */}
                <div className="no-print space-y-3 pt-2 border-t border-ink-800">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold text-slate-200">
                      Revisión rápida de errores ({incorrectIndices.length})
                    </div>
                    {incorrectIndices.length > 0 && (
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => applyReviewFilter("incorrect")}
                      >
                        Filtrar Incorrectas en Navegador
                      </Button>
                    )}
                  </div>

                  {incorrectIndices.length === 0 ? (
                    <Badge tone="success">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Puntaje perfecto: 0 respuestas incorrectas en este intento.
                    </Badge>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {incorrectIndices.map((idx) => {
                        const q = activeQuestions[idx];
                        const unanswered = selectedAnswers[idx] === undefined;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => jumpToQuestion(idx)}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-[11px] tabular-nums transition-colors duration-150 ${
                              currentIdx === idx
                                ? "border-signal bg-signal/15 text-signal font-bold"
                                : "border-rose-500/35 bg-rose-500/10 text-rose-200 hover:border-rose-400"
                            }`}
                          >
                            <XCircle className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                            <span>
                              P{idx + 1} · {q.domain}
                            </span>
                            {unanswered && (
                              <span className="text-[10px] text-amber-300">(Sin resp.)</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {incorrectIndices.length > 0 && (
                  <div className="print-only space-y-3 pt-4 border-t border-slate-300">
                    <h3 className="text-sm font-bold text-slate-900">
                      Revisión de Preguntas Incorrectas o Sin Responder
                    </h3>
                    <div className="space-y-2.5 text-xs">
                      {incorrectIndices.map((idx) => {
                        const q = activeQuestions[idx];
                        const chosen = selectedAnswers[idx];
                        return (
                          <div
                            key={q.id || idx}
                            className="border border-slate-300 rounded-lg p-3 space-y-1"
                          >
                            <div className="font-bold text-slate-900">
                              {idx + 1}. [{q.domain}] {q.question}
                            </div>
                            <div className="text-rose-700">
                              Tu respuesta:{" "}
                              {chosen !== undefined ? q.options[chosen] : "Sin responder"}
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
              </Panel>
            </>
          )}

          {/* Historial de intentos */}
          {history.length > 0 && (
            <Panel className="no-print p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-signal">
                  <History className="h-4 w-4" />
                  Historial de Simulacros Recientes
                </div>
                <div className="flex rounded-xl border border-slate-700 bg-[#05080f] p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setHistoryFilter("current")}
                    className={`rounded-lg px-2.5 py-1 whitespace-nowrap transition-colors duration-150 ${
                      historyFilter === "current"
                        ? "bg-signal text-ink-950 font-bold"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    {currentBankLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => setHistoryFilter("all")}
                    className={`rounded-lg px-2.5 py-1 whitespace-nowrap transition-colors duration-150 ${
                      historyFilter === "all"
                        ? "bg-signal text-ink-950 font-bold"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    Todos ({history.length})
                  </button>
                </div>
              </div>

              {filteredHistory.length === 0 ? (
                <EmptyState
                  icon={<History className="h-5 w-5 text-signal" />}
                  title={`Sin intentos recientes para ${currentBankLabel}`}
                  description="Todavía no has completado un simulacro guardado en este banco, pero tienes intentos registrados en otras certificaciones."
                  action={
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setHistoryFilter("all")}
                    >
                      Ver todos los bancos ({history.length})
                    </Button>
                  }
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono tabular-nums">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-300">
                        <th className="py-2 pr-3">Certificación</th>
                        <th className="py-2 pr-3">Puntaje</th>
                        <th className="py-2 pr-3">Precisión</th>
                        <th className="py-2 pr-3">Resultado</th>
                        <th className="py-2 pr-3">Duración</th>
                        <th className="py-2">Fecha</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {filteredHistory.map((h) => (
                        <tr key={h.id} className="text-slate-200">
                          <td className="py-2 pr-3">
                            <Badge tone="neutral">{formatExamAttemptBadge(h.exam_id)}</Badge>
                          </td>
                          <td className="py-2 pr-3 font-bold text-white">
                            {h.score}/{h.max_score}
                          </td>
                          <td className="py-2 pr-3 text-signal">{Math.round(h.percentage)}%</td>
                          <td className="py-2 pr-3">
                            <Badge tone={h.passed ? "success" : "danger"}>
                              {h.passed ? "PASS" : "FAIL"}
                            </Badge>
                          </td>
                          <td className="py-2 pr-3 text-slate-300">
                            {formatTime(h.time_spent_seconds)}
                          </td>
                          <td className="py-2 text-slate-400">
                            {new Date(h.created_at).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
          )}
        </div>
      </div>

      {/* Confirmation Modal */}
      <Modal
        open={showConfirmModal}
        onClose={() => setShowConfirmModal(false)}
        title="¿Finalizar el Examen?"
        icon={<AlertTriangle className="h-5 w-5 text-amber-400" />}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setShowConfirmModal(false)}>
              Continuar Respondiendo
            </Button>
            <Button variant="primary" onClick={handleSubmitExam} className="whitespace-nowrap">
              Sí, Finalizar y Calificar
            </Button>
          </>
        }
      >
        <p className="text-xs text-slate-200 leading-relaxed">
          Has respondido {Object.keys(selectedAnswers).length} de {activeQuestions.length}{" "}
          preguntas. Una vez finalizado, se calculará tu puntaje sobre {exam.maxScore} puntos y
          podrás revisar todas las explicaciones técnicas.
        </p>
      </Modal>
    </div>
  );
}

"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Terminal,
  RotateCcw,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Flame,
  ArrowRight,
  AlertTriangle,
  SlidersHorizontal,
} from "lucide-react";
import {
  generateSubnetQuestion,
  SubnetQuestion,
  SubnetQuestionDifficulty,
  SubnetQuestionFocus,
  calculateSubnet,
} from "@/lib/subnet-utils";
import { notifyToast } from "@/lib/toast";
import { Badge, Button, Panel, SelectInput } from "@/components/ui";

const DIFFICULTY_OPTIONS: { id: SubnetQuestionDifficulty; label: string }[] = [
  { id: "basic", label: "Básico (/24-/30)" },
  { id: "intermediate", label: "Intermedio (/16-/23)" },
  { id: "all", label: "Mixto" },
];

const FOCUS_OPTIONS: { id: SubnetQuestionFocus; label: string }[] = [
  { id: "all", label: "Todos los tipos" },
  { id: "network", label: "Dirección de Red" },
  { id: "broadcast", label: "Broadcast" },
  { id: "first_host", label: "Primer Host" },
  { id: "last_host", label: "Último Host" },
  { id: "mask", label: "Máscara Decimal" },
  { id: "usable_hosts", label: "Hosts Utilizables" },
];

export default function SubnettingPracticePage() {
  const [difficulty, setDifficulty] = useState<SubnetQuestionDifficulty>("all");
  const [focus, setFocus] = useState<SubnetQuestionFocus>("all");
  const [quiz, setQuiz] = useState<SubnetQuestion | null>(null);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [sessionStats, setSessionStats] = useState({
    correct: 0,
    total: 0,
    streak: 0,
  });
  const [stats, setStats] = useState({
    correct: 0,
    incorrect: 0,
    currentStreak: 0,
    bestStreak: 0,
  });

  const nextQuestion = useCallback(
    (nextDiff: SubnetQuestionDifficulty = difficulty, nextFocus: SubnetQuestionFocus = focus) => {
      setQuiz(generateSubnetQuestion({ difficulty: nextDiff, focus: nextFocus }));
      setSelectedIdx(null);
      setSubmitted(false);
      setSaveError(null);
    },
    [difficulty, focus]
  );

  useEffect(() => {
    setQuiz(generateSubnetQuestion({ difficulty: "all", focus: "all" }));
    fetch("/api/progress")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (data.subnetStats) {
          setStats({
            correct: data.subnetStats.correct_answers || 0,
            incorrect: data.subnetStats.incorrect_answers || 0,
            currentStreak: data.subnetStats.current_streak || 0,
            bestStreak: data.subnetStats.best_streak || 0,
          });
        }
      })
      .catch(() => {});
  }, []);

  const handleAnswer = useCallback(
    async (idx: number) => {
      if (submitted || !quiz || idx < 0 || idx >= quiz.options.length) return;
      setSelectedIdx(idx);
      setSubmitted(true);
      setSaveError(null);

      const isCorrect = quiz.options[idx] === quiz.correctAnswer;
      setSessionStats((prev) => ({
        correct: prev.correct + (isCorrect ? 1 : 0),
        total: prev.total + 1,
        streak: isCorrect ? prev.streak + 1 : 0,
      }));

      try {
        const res = await fetch("/api/progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "subnet",
            payload: { isCorrect },
          }),
        });
        if (!res.ok) {
          throw new Error(`No se pudo guardar el progreso (HTTP ${res.status})`);
        }
        const data = await res.json();
        if (data.stats) {
          setStats({
            correct: data.stats.correct_answers,
            incorrect: data.stats.incorrect_answers,
            currentStreak: data.stats.current_streak,
            bestStreak: data.stats.best_streak,
          });
        }
        window.dispatchEvent(new Event("ns:progress-updated"));
      } catch (e: any) {
        const msg = e?.message || "Error al guardar estadísticas de práctica";
        setSaveError(msg);
        notifyToast(msg, "error", 3200);
      }
    },
    [quiz, submitted]
  );

  const handleResetSession = () => {
    setDifficulty("all");
    setFocus("all");
    setSessionStats({ correct: 0, total: 0, streak: 0 });
    nextQuestion("all", "all");
    notifyToast("Sesión de práctica reiniciada", "info", 2000);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (!quiz) return;

      if (!submitted && ["1", "2", "3", "4"].includes(e.key)) {
        const idx = parseInt(e.key, 10) - 1;
        if (idx < quiz.options.length) {
          e.preventDefault();
          handleAnswer(idx);
        }
      } else if (submitted && (e.key === "Enter" || e.key.toLowerCase() === "n")) {
        e.preventDefault();
        nextQuestion();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [quiz, submitted, handleAnswer, nextQuestion]);

  if (!quiz) {
    return (
      <div
        aria-busy="true"
        aria-label="Cargando ejercicio de subneteo"
        className="mx-auto max-w-4xl px-4 py-7 sm:px-6 lg:px-8 space-y-6"
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-ink-800 pb-5">
          <div className="space-y-2.5 w-full min-w-0">
            <div className="h-5 w-44 max-w-full rounded-md bg-slate-800/80 animate-pulse" />
            <div className="h-8 w-full max-w-80 rounded-lg bg-slate-800/80 animate-pulse" />
            <div className="h-4 w-full max-w-72 rounded bg-slate-800/60 animate-pulse" />
          </div>
          <div className="h-16 w-full sm:w-64 rounded-2xl bg-slate-800/80 animate-pulse shrink-0" />
        </div>

        <Panel className="p-4 sm:p-8 space-y-6">
          <div className="h-28 rounded-xl bg-slate-800/60 animate-pulse" />
          <div className="h-6 w-3/4 rounded bg-slate-800/70 animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-14 rounded-xl bg-slate-800/60 animate-pulse" />
            ))}
          </div>
        </Panel>
      </div>
    );
  }

  const mask = calculateSubnet(quiz.ip, quiz.cidr).mask;
  const sessionAccuracy =
    sessionStats.total > 0 ? Math.round((sessionStats.correct / sessionStats.total) * 100) : 0;

  return (
    <div className="mx-auto max-w-4xl px-4 py-7 sm:px-6 lg:px-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 border-b border-ink-800 pb-5">
        <div className="space-y-1.5">
          <Badge tone="signal">
            <Terminal className="h-3.5 w-3.5" />
            Entrenador de Cálculo Mental
          </Badge>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Práctica Infinita de Subneteo IPv4
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
            Entrena cálculo rápido de subredes, broadcasts, rangos utilizables y máscaras decimales.
          </p>
        </div>

        {/* Streaks Card */}
        <Panel className="flex w-full lg:w-auto flex-wrap items-center gap-3 sm:gap-4 px-4 py-3 font-mono text-xs tabular-nums">
          <div className="flex items-center gap-2 text-amber-300">
            <Flame className="h-5 w-5 fill-current shrink-0" />
            <div>
              <div className="text-[10px] text-slate-400 uppercase">Racha Actual</div>
              <div className="text-base font-bold text-white">{stats.currentStreak}</div>
            </div>
          </div>
          <div className="h-8 w-px bg-ink-800" />
          <div>
            <div className="text-[10px] text-slate-400 uppercase">Mejor Racha</div>
            <div className="text-base font-bold text-signal">{stats.bestStreak}</div>
          </div>
          <div className="h-8 w-px bg-ink-800" />
          <div>
            <div className="text-[10px] text-slate-400 uppercase">Aciertos</div>
            <div className="text-base font-bold text-emerald-300">{stats.correct}</div>
          </div>
          <div className="h-8 w-px bg-ink-800" />
          <div>
            <div className="text-[10px] text-slate-400 uppercase">Sesión</div>
            <div className="text-base font-bold text-slate-200">
              {sessionStats.correct}/{sessionStats.total}
              {sessionStats.total > 0 ? ` (${sessionAccuracy}%)` : ""}
            </div>
          </div>
        </Panel>
      </div>

      {/* Filters & Session Controls */}
      <Panel className="p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 mr-1">
            <SlidersHorizontal className="h-3.5 w-3.5 text-signal" />
            Dificultad:
          </span>
          {DIFFICULTY_OPTIONS.map((opt) => {
            const active = difficulty === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setDifficulty(opt.id);
                  nextQuestion(opt.id, focus);
                }}
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  active
                    ? "border-signal/45 bg-signal/15 text-signal"
                    : "border-slate-800 bg-[#05080f] text-slate-300 hover:border-slate-600 hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <SelectInput
            aria-label="Filtrar por tipo de pregunta"
            controlSize="sm"
            wrapperClassName="w-full sm:w-44"
            value={focus}
            onChange={(e) => {
              const nextF = e.target.value as SubnetQuestionFocus;
              setFocus(nextF);
              nextQuestion(difficulty, nextF);
            }}
          >
            {FOCUS_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </SelectInput>

          <Button variant="outline" size="xs" onClick={handleResetSession}>
            <RotateCcw className="h-3.5 w-3.5" />
            Reiniciar sesión
          </Button>
        </div>
      </Panel>

      {/* Main Question Card */}
      <Panel variant="hero" className="p-4 sm:p-8 space-y-6 min-w-0">
        {/* IP Banner */}
        <Panel variant="well" className="border-signal/30 p-4 sm:p-6 text-center space-y-2 min-w-0">
          <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
            Dirección IP & Prefijo de Prueba
          </div>
          <div className="text-xl sm:text-3xl md:text-4xl font-extrabold font-mono tabular-nums text-signal tracking-normal sm:tracking-wide break-all">
            {quiz.ip}/{quiz.cidr}
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-400 break-words">
            Máscara de subred: <strong className="text-slate-200">{mask}</strong>
          </div>
        </Panel>

        {/* Question Text */}
        <div className="text-center sm:text-left min-w-0">
          <h2 className="font-display text-lg font-bold text-white break-words">{quiz.question}</h2>
        </div>

        {/* Options */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
          {quiz.options.map((opt: string, idx: number) => {
            let style =
              "border-slate-800 bg-[#05080f] text-slate-200 hover:border-signal/55 hover:bg-ink-900";

            if (selectedIdx === idx) {
              style = "border-signal bg-signal/15 text-white font-bold";
            }

            if (submitted) {
              if (opt === quiz.correctAnswer) {
                style = "border-emerald-500/70 bg-emerald-500/15 text-emerald-200 font-bold";
              } else if (selectedIdx === idx && opt !== quiz.correctAnswer) {
                style = "border-rose-500/70 bg-rose-500/15 text-rose-200 line-through";
              } else {
                style = "border-slate-800/80 bg-[#05080f]/75 text-slate-400";
              }
            }

            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleAnswer(idx)}
                disabled={submitted}
                className={`flex w-full min-w-0 items-center justify-between gap-2 rounded-xl border p-3.5 sm:p-4 font-mono text-sm tabular-nums transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal ${style}`}
              >
                <span className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-slate-700 bg-ink-900 text-[10px] text-slate-400">
                    {idx + 1}
                  </span>
                  <span className="truncate">{opt}</span>
                </span>
                {submitted && opt === quiz.correctAnswer && (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                )}
                {submitted && selectedIdx === idx && opt !== quiz.correctAnswer && (
                  <XCircle className="h-4 w-4 text-rose-400 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* Save error alert */}
        {saveError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200"
          >
            <AlertTriangle className="h-4 w-4 text-rose-300 shrink-0" />
            <span>{saveError}</span>
          </div>
        )}

        {/* Explanation & Steps if submitted */}
        {submitted && (
          <Panel variant="well" className="p-4 sm:p-5 space-y-2.5 min-w-0">
            <div className="flex items-center gap-2 font-mono text-xs font-bold text-signal">
              <HelpCircle className="h-4 w-4 shrink-0" />
              <span>Resolución Técnica Paso a Paso</span>
            </div>
            <p className="text-slate-200 leading-relaxed text-sm break-words">{quiz.explanation}</p>
          </Panel>
        )}

        {/* Action Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-800 pt-4">
          <div className="text-xs text-slate-400">
            {submitted ? (
              <span
                className={
                  quiz.options[selectedIdx!] === quiz.correctAnswer
                    ? "text-emerald-300 font-semibold"
                    : "text-rose-300 font-semibold"
                }
              >
                {quiz.options[selectedIdx!] === quiz.correctAnswer
                  ? "Respuesta correcta (pulsa Enter o N para continuar)"
                  : "Respuesta incorrecta (pulsa Enter o N para continuar)"}
              </span>
            ) : (
              "Selecciona una opción o pulsa las teclas 1–4 para responder."
            )}
          </div>

          <div className="flex items-center gap-2">
            {submitted && (
              <Button variant="primary" size="sm" onClick={() => nextQuestion()}>
                Siguiente Ejercicio
                <ArrowRight className="h-4 w-4" />
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => nextQuestion()}
              title="Saltar pregunta actual"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Saltar
            </Button>
          </div>
        </div>
      </Panel>
    </div>
  );
}

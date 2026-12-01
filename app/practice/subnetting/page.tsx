"use client";

import React, { useState, useEffect } from "react";
import {
  Terminal,
  Zap,
  RotateCcw,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Flame,
  Award,
  ArrowRight,
} from "lucide-react";
import { generateSubnetQuestion, SubnetQuestion, calculateSubnet } from "@/lib/subnet-utils";

export default function SubnettingPracticePage() {
  const [quiz, setQuiz] = useState<SubnetQuestion | null>(null);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [stats, setStats] = useState({
    correct: 0,
    incorrect: 0,
    currentStreak: 0,
    bestStreak: 0,
  });

  const nextQuestion = () => {
    setQuiz(generateSubnetQuestion());
    setSelectedIdx(null);
    setSubmitted(false);
  };

  useEffect(() => {
    nextQuestion();
    fetch("/api/progress")
      .then((res) => res.json())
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

  const handleAnswer = async (idx: number) => {
    if (submitted || !quiz) return;
    setSelectedIdx(idx);
    setSubmitted(true);

    const isCorrect = quiz.options[idx] === quiz.correctAnswer;

    try {
      const res = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "subnet",
          payload: { isCorrect },
        }),
      });
      const data = await res.json();
      if (data.stats) {
        setStats({
          correct: data.stats.correct_answers,
          incorrect: data.stats.incorrect_answers,
          currentStreak: data.stats.current_streak,
          bestStreak: data.stats.best_streak,
        });
      }
    } catch (e) {
      console.error("Error saving subnet stats:", e);
    }
  };

  if (!quiz) return null;
  const mask = calculateSubnet(quiz.ip, quiz.cidr).mask;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-ink-800 pb-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 rounded-full border border-signal/30 bg-signal/10 px-3 py-1 text-xs font-semibold text-signal">
            <Terminal className="h-3.5 w-3.5" />
            Entrenador de Cálculo Mental
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Práctica Infinita de Subneteo IPv4
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Resuelve preguntas de examen sobre cálculo de subredes, broadcasts, rangos utilizables y wildcards.
          </p>
        </div>

        {/* Streaks Card */}
        <div className="flex items-center gap-3 rounded-2xl border border-ink-800 bg-ink-900/90 p-3.5 font-mono text-xs shadow-lg">
          <div className="flex items-center gap-1.5 text-amber-400">
            <Flame className="h-5 w-5 fill-current" />
            <div>
              <div className="text-[10px] text-slate-500 uppercase">Racha Actual</div>
              <div className="text-base font-bold text-white">{stats.currentStreak} 🔥</div>
            </div>
          </div>
          <div className="h-8 w-px bg-ink-800" />
          <div>
            <div className="text-[10px] text-slate-500 uppercase">Mejor Racha</div>
            <div className="text-base font-bold text-signal">{stats.bestStreak}</div>
          </div>
          <div className="h-8 w-px bg-ink-800" />
          <div>
            <div className="text-[10px] text-slate-500 uppercase">Aciertos</div>
            <div className="text-base font-bold text-emerald-400">{stats.correct}</div>
          </div>
        </div>
      </div>

      {/* Main Question Card */}
      <div className="rounded-2xl border border-ink-800 bg-ink-900/80 p-6 sm:p-8 space-y-6 shadow-xl backdrop-blur-sm">
        {/* IP Banner */}
        <div className="rounded-xl border border-signal/30 bg-signal/5 p-6 text-center space-y-2">
          <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
            Dirección IP & Prefijo de Prueba
          </div>
          <div className="text-3xl sm:text-4xl font-extrabold font-mono text-signal tracking-wide">
            {quiz.ip} /{quiz.cidr}
          </div>
          <div className="text-xs font-mono text-slate-500">
            Máscara de subred: <strong className="text-slate-300">{mask}</strong>
          </div>
        </div>

        {/* Question Text */}
        <div className="text-center sm:text-left">
          <h2 className="text-lg font-bold text-white">{quiz.question}</h2>
        </div>

        {/* Options */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {quiz.options.map((opt: string, idx: number) => {
            let style =
              "border-ink-800 bg-ink-950 text-slate-200 hover:border-signal/50 hover:bg-ink-900";

            if (selectedIdx === idx) {
              style = "border-signal bg-signal/15 text-white font-bold";
            }

            if (submitted) {
              if (opt === quiz.correctAnswer) {
                style = "border-emerald-500 bg-emerald-500/20 text-emerald-200 font-bold";
              } else if (selectedIdx === idx && opt !== quiz.correctAnswer) {
                style = "border-rose-500 bg-rose-500/20 text-rose-200 line-through";
              } else {
                style = "border-ink-800 bg-ink-950/40 text-slate-600 opacity-60";
              }
            }

            return (
              <button
                key={idx}
                onClick={() => handleAnswer(idx)}
                disabled={submitted}
                className={`flex items-center justify-between rounded-xl border p-4 font-mono text-sm transition text-left ${style}`}
              >
                <span>{opt}</span>
                {submitted && opt === quiz.correctAnswer && (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 ml-2" />
                )}
                {submitted && selectedIdx === idx && opt !== quiz.correctAnswer && (
                  <XCircle className="h-4 w-4 text-rose-400 shrink-0 ml-2" />
                )}
              </button>
            );
          })}
        </div>

        {/* Explanation & Steps if submitted */}
        {submitted && (
          <div className="rounded-xl border border-ink-800 bg-ink-950 p-5 space-y-3 font-mono text-xs">
            <div className="flex items-center gap-2 font-bold text-signal">
              <HelpCircle className="h-4 w-4" />
              <span>Resolución Técnica Paso a Paso:</span>
            </div>
            <p className="text-slate-300 leading-relaxed font-sans text-sm">
              {quiz.explanation}
            </p>
          </div>
        )}

        {/* Action Controls */}
        <div className="flex items-center justify-between border-t border-ink-800 pt-4">
          <div className="text-xs text-slate-400">
            {submitted ? (
              <span className={quiz.options[selectedIdx!] === quiz.correctAnswer ? "text-emerald-400 font-semibold" : "text-rose-400 font-semibold"}>
                {quiz.options[selectedIdx!] === quiz.correctAnswer ? "✓ ¡Respuesta Correcta!" : "✗ Respuesta Incorrecta"}
              </span>
            ) : (
              "Selecciona la opción correcta para verificar."
            )}
          </div>

          <div className="flex items-center gap-2">
            {submitted && (
              <button
                onClick={nextQuestion}
                className="flex items-center gap-2 rounded-xl bg-signal px-5 py-2 text-xs font-bold text-ink-950 hover:bg-signal-dim shadow-glow transition"
              >
                Siguiente Ejercicio <ArrowRight className="h-4 w-4" />
              </button>
            )}
            <button
              onClick={nextQuestion}
              className="flex items-center gap-1.5 rounded-lg border border-ink-700 bg-ink-800 px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white transition"
              title="Saltar pregunta actual"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Saltar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

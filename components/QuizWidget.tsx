"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, XCircle, HelpCircle, Award, RotateCcw } from "lucide-react";
import { QuizQuestion } from "@/lib/content";
import { notifyToast } from "@/lib/toast";

interface QuizWidgetProps {
  quiz: QuizQuestion[];
  lessonSlug: string;
  moduleSlug: string;
  onCompleted?: (score: number) => void;
}

export function QuizWidget({
  quiz,
  lessonSlug,
  moduleSlug,
  onCompleted,
}: QuizWidgetProps) {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedRecord, setSavedRecord] = useState<{ completed: boolean; score: number } | null>(null);

  useEffect(() => {
    fetch("/api/progress")
      .then((res) => res.json())
      .then((data) => {
        const entry = (data.lessons || []).find(
          (l: any) => l.lesson_slug === lessonSlug && l.module_slug === moduleSlug
        );
        if (entry && (entry.completed === 1 || entry.quiz_score > 0)) {
          setSavedRecord({
            completed: entry.completed === 1,
            score: entry.quiz_score || 0,
          });
        }
      })
      .catch(() => {});
  }, [lessonSlug, moduleSlug]);

  const handleSelect = (questionIndex: number, optionIndex: number) => {
    if (submitted) return;
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionIndex]: optionIndex,
    }));
  };

  const calculateScore = () => {
    let correct = 0;
    quiz.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.answer) {
        correct++;
      }
    });
    return correct;
  };

  const handleSubmit = async () => {
    if (Object.keys(selectedAnswers).length < quiz.length) {
      notifyToast("Responde todas las preguntas antes de enviar la evaluación.", "warning", 2800);
      return;
    }

    setSubmitted(true);
    const score = calculateScore();
    const passed = score >= Math.ceil(quiz.length * 0.75);

    setSaving(true);
    try {
      await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "lesson",
          payload: {
            lessonSlug,
            moduleSlug,
            completed: passed,
            quizScore: score,
          },
        }),
      });
      setSavedRecord((prev) => ({
        completed: passed || !!prev?.completed,
        score: Math.max(score, prev?.score || 0),
      }));
      window.dispatchEvent(new Event("ns:progress-updated"));
      onCompleted?.(score);
    } catch (e) {
      console.error("Error saving lesson progress:", e);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setSelectedAnswers({});
    setSubmitted(false);
  };

  const score = calculateScore();
  const allAnswered = Object.keys(selectedAnswers).length === quiz.length;
  const passed = score >= Math.ceil(quiz.length * 0.75);

  return (
    <div className="mt-8 rounded-xl border border-ink-800 bg-ink-900/90 p-6 shadow-sm">
      <div className="mb-6 flex items-center justify-between border-b border-ink-800 pb-4">
        <div>
          <h3 className="flex items-center gap-2 text-lg font-bold text-white">
            <HelpCircle className="h-5 w-5 text-signal" />
            Evaluación Rápida de Comprensión
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            Responde las {quiz.length} preguntas técnicas para verificar tus conocimientos y registrar tu progreso.
          </p>
        </div>

        {submitted ? (
          <div
            className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
              passed
                ? "border-emerald-500/40 bg-emerald-950/40 text-emerald-300"
                : "border-rose-500/40 bg-rose-950/40 text-rose-300"
            }`}
          >
            <Award className="h-4 w-4" />
            <span>
              Puntaje: {score}/{quiz.length} ({passed ? "Aprobado" : "Repasa el tema"})
            </span>
          </div>
        ) : savedRecord ? (
          <div
            className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
              savedRecord.completed
                ? "border-emerald-500/40 bg-emerald-950/40 text-emerald-300"
                : "border-slate-700 bg-ink-950 text-slate-300"
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>
              Mejor marca guardada: {savedRecord.score}/{quiz.length}
            </span>
          </div>
        ) : null}
      </div>

      <div className="space-y-6">
        {quiz.map((q, qIdx) => {
          const userChoice = selectedAnswers[qIdx];
          const isCorrect = userChoice === q.answer;

          return (
            <div
              key={qIdx}
              className={`rounded-lg border p-4 transition ${
                submitted
                  ? isCorrect
                    ? "border-emerald-500/30 bg-emerald-950/10"
                    : "border-rose-500/30 bg-rose-950/10"
                  : "border-ink-800 bg-ink-950/60"
              }`}
            >
              <div className="mb-3 flex items-start gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink-800 text-xs font-mono text-signal">
                  {qIdx + 1}
                </span>
                <p className="text-sm font-semibold text-slate-200">{q.q}</p>
              </div>

              <div className="space-y-2 pl-7">
                {q.options.map((opt, optIdx) => {
                  const isSelected = userChoice === optIdx;
                  let optStyle = "border-ink-800 bg-ink-900/60 text-slate-300 hover:border-slate-600";

                  if (submitted) {
                    if (optIdx === q.answer) {
                      optStyle = "border-emerald-500/60 bg-emerald-900/30 text-emerald-200 font-medium";
                    } else if (isSelected && !isCorrect) {
                      optStyle = "border-rose-500/60 bg-rose-900/30 text-rose-200";
                    } else {
                      optStyle = "border-ink-800 bg-ink-900/30 text-slate-500";
                    }
                  } else if (isSelected) {
                    optStyle = "border-signal bg-signal/10 text-white font-medium";
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={submitted}
                      onClick={() => handleSelect(qIdx, optIdx)}
                      className={`flex w-full items-center justify-between rounded-md border p-2.5 text-left text-xs transition ${optStyle}`}
                    >
                      <span>{opt}</span>
                      {submitted && optIdx === q.answer && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      )}
                      {submitted && isSelected && !isCorrect && (
                        <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                      )}
                    </button>
                  );
                })}
              </div>

              {submitted && (
                <div className="mt-3 rounded border border-ink-700 bg-ink-900/80 p-2.5 pl-7 text-xs text-slate-300">
                  <strong className="text-signal">Explicación oficial: </strong>
                  {q.explain}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-ink-800 pt-4">
        {submitted ? (
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 rounded-lg border border-ink-700 bg-ink-800 px-4 py-2 text-xs font-semibold text-slate-300 transition hover:border-signal hover:text-signal"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reintentar Quiz
          </button>
        ) : (
          <div className="text-xs text-slate-500">
            {Object.keys(selectedAnswers).length} de {quiz.length} respondidas
          </div>
        )}

        {!submitted && (
          <button
            onClick={handleSubmit}
            disabled={!allAnswered || saving}
            className={`rounded-lg px-5 py-2 text-xs font-bold transition ${
              allAnswered
                ? "bg-signal text-ink-950 shadow-glow hover:bg-signal-dim"
                : "cursor-not-allowed bg-ink-800 text-slate-500"
            }`}
          >
            {saving ? "Guardando..." : "Evaluar Respuestas"}
          </button>
        )}
      </div>
    </div>
  );
}

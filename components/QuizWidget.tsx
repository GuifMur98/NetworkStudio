"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, XCircle, HelpCircle, Award, RotateCcw, AlertTriangle } from "lucide-react";
import { QuizQuestion } from "@/lib/content";
import { notifyToast } from "@/lib/toast";
import { Badge, Button, Panel } from "@/components/ui";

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
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedRecord, setSavedRecord] = useState<{ completed: boolean; score: number } | null>(null);

  useEffect(() => {
    fetch("/api/progress")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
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
    setSaveError(null);
    const score = calculateScore();
    const passed = score >= Math.ceil(quiz.length * 0.75);

    setSaving(true);
    try {
      const res = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "lesson",
          payload: {
            lessonSlug,
            moduleSlug,
            completed: passed,
            quizScore: score,
            quizTotal: quiz.length,
          },
        }),
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => null);
        throw new Error(errBody?.error || `No se pudo guardar el progreso (HTTP ${res.status})`);
      }
      setSavedRecord((prev) => ({
        completed: passed || !!prev?.completed,
        score: Math.max(score, prev?.score || 0),
      }));
      window.dispatchEvent(new Event("ns:progress-updated"));
      onCompleted?.(score);
    } catch (e: any) {
      const msg = e?.message || "Error al guardar el progreso de la lección";
      setSaveError(msg);
      notifyToast(msg, "error", 3200);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setSelectedAnswers({});
    setSubmitted(false);
    setSaveError(null);
  };

  const score = calculateScore();
  const allAnswered = Object.keys(selectedAnswers).length === quiz.length;
  const passed = score >= Math.ceil(quiz.length * 0.75);

  return (
    <Panel className="mt-8 p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-ink-800 pb-4">
        <div>
          <h3 className="font-display flex items-center gap-2 text-lg font-bold text-white">
            <HelpCircle className="h-5 w-5 text-signal" />
            Evaluación Rápida de Comprensión
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            Responde las {quiz.length} preguntas técnicas para verificar tus conocimientos y registrar tu progreso.
          </p>
        </div>

        {submitted ? (
          <Badge tone={passed ? "success" : "danger"} className="tabular-nums px-3 py-1.5 text-xs">
            <Award className="h-4 w-4" />
            <span>
              Puntaje: {score}/{quiz.length} ({passed ? "Aprobado" : "Repasa el tema"})
            </span>
          </Badge>
        ) : savedRecord ? (
          <Badge
            tone={savedRecord.completed ? "success" : "neutral"}
            className="tabular-nums px-3 py-1.5 text-xs"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>
              Mejor marca guardada: {savedRecord.score}/{quiz.length}
            </span>
          </Badge>
        ) : null}
      </div>

      <div className="space-y-5">
        {quiz.map((q, qIdx) => {
          const userChoice = selectedAnswers[qIdx];
          const isCorrect = userChoice === q.answer;

          return (
            <div
              key={qIdx}
              className={`rounded-xl border p-4 transition-colors ${
                submitted
                  ? isCorrect
                    ? "border-emerald-500/35 bg-emerald-950/15"
                    : "border-rose-500/35 bg-rose-950/15"
                  : "border-ink-800 bg-[#04070e]"
              }`}
            >
              <div className="mb-3 flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink-800 text-xs font-mono tabular-nums text-signal">
                  {qIdx + 1}
                </span>
                <p className="text-sm font-semibold text-slate-100">{q.q}</p>
              </div>

              <div className="space-y-2 pl-7">
                {q.options.map((opt, optIdx) => {
                  const isSelected = userChoice === optIdx;
                  let optStyle =
                    "border-ink-800 bg-ink-900/70 text-slate-200 hover:border-slate-500";

                  if (submitted) {
                    if (optIdx === q.answer) {
                      optStyle =
                        "border-emerald-500/60 bg-emerald-900/30 text-emerald-200 font-medium";
                    } else if (isSelected && !isCorrect) {
                      optStyle = "border-rose-500/60 bg-rose-900/30 text-rose-200";
                    } else {
                      optStyle = "border-ink-800/80 bg-ink-900/30 text-slate-400";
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
                      className={`flex w-full items-center justify-between gap-2 rounded-lg border p-2.5 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal ${optStyle}`}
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
                <div className="mt-3 rounded-lg border border-ink-700 bg-ink-900/85 p-3 pl-7 text-xs text-slate-200">
                  <strong className="text-signal">Explicación oficial: </strong>
                  {q.explain}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {saveError && (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200"
        >
          <AlertTriangle className="h-4 w-4 text-rose-300 shrink-0" />
          <span>{saveError}</span>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-ink-800 pt-4">
        {submitted ? (
          <Button variant="outline" size="sm" onClick={handleReset}>
            <RotateCcw className="h-3.5 w-3.5" />
            Reintentar Quiz
          </Button>
        ) : (
          <div className="font-mono text-xs tabular-nums text-slate-400">
            {Object.keys(selectedAnswers).length} de {quiz.length} respondidas
          </div>
        )}

        {!submitted && (
          <Button
            variant="primary"
            size="sm"
            onClick={handleSubmit}
            disabled={!allAnswered || saving}
            loading={saving}
          >
            {saving ? "Guardando..." : "Evaluar Respuestas"}
          </Button>
        )}
      </div>
    </Panel>
  );
}

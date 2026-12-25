"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { Bot, Send, Sparkles, X, Cpu } from "lucide-react";
import type { LabAddressing } from "@/lib/content";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { consumeAiTutorResponse } from "@/lib/sse-client";

interface DrawerMessage {
  role: "user" | "assistant";
  content: string;
  provider?: string;
  model?: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  labSlug: string;
  labTitle: string;
  tasks: string[];
  addressing: LabAddressing[];
  evalResult: any;
}

export function LabTutorDrawer({
  open,
  onClose,
  labSlug,
  labTitle,
  tasks,
  addressing,
  evalResult,
}: Props) {
  const [messages, setMessages] = useState<DrawerMessage[]>([
    {
      role: "assistant",
      content: `Hola 👋 Estoy listo para ayudarte con **${labTitle}**.\n\nPídeme una pista sobre cualquier tarea o pregúntame por qué falló un check de evaluación sin revelar de golpe la solución completa.`,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const titleId = useId();
  const drawerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const rafId = requestAnimationFrame(() => inputRef.current?.focus());

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key === "Tab" && drawerRef.current) {
        const focusables = Array.from(
          drawerRef.current.querySelectorAll<HTMLElement>(
            "a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])"
          )
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", onKey);
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === "function") {
        previousFocusRef.current.focus();
      }
    };
  }, [open]);

  if (!open) return null;

  const sendMessage = async (textOverride?: string) => {
    const q = (textOverride || input).trim();
    if (!q || loading) return;

    const nextUser: DrawerMessage = { role: "user", content: q };
    setMessages((prev) => [...prev, nextUser]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: q,
          stream: true,
          labContext: {
            slug: labSlug,
            title: labTitle,
            tasks,
            addressing,
            evalResult,
          },
          conversationHistory: messages.slice(-6).map((m) => ({
            sender: m.role,
            text: m.content,
          })),
        }),
      });

      const result = await consumeAiTutorResponse(
        res,
        "No se pudo obtener respuesta del tutor.",
        (accumulated, meta, isFirstChunk) => {
          if (isFirstChunk) {
            setMessages((prev) => [
              ...prev,
              {
                role: "assistant",
                content: accumulated,
                provider: meta.provider,
                model: meta.model,
              },
            ]);
          } else {
            setMessages((prev) => {
              const next = [...prev];
              const last = next[next.length - 1];
              if (last && last.role === "assistant") {
                next[next.length - 1] = {
                  ...last,
                  content: accumulated,
                  provider: meta.provider || last.provider,
                  model: meta.model || last.model,
                };
              }
              return next;
            });
          }
        }
      );

      if (!result.streamed) {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: result.content,
            provider: result.provider,
            model: result.model,
          },
        ]);
      }
    } catch (e: any) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: `Error: ${e.message}` },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px] transition-opacity duration-200"
      onClick={onClose}
    >
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className="ns-drawer-right flex h-full w-full max-w-md flex-col border-l border-slate-700 bg-[#060911]/95 shadow-2xl backdrop-blur-xl"
      >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 bg-[#0a101d] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-signal/30 bg-signal/15 text-signal">
            <Bot className="h-4 w-4" />
          </div>
          <div>
            <div id={titleId} className="text-xs font-bold text-white">Tutor IA Contextual del Lab</div>
            <div className="text-[10px] font-mono text-slate-400 truncate max-w-[260px]">
              {labTitle}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar tutor IA"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-800/80 bg-[#05080f] px-3 py-2">
        <button
          onClick={() => sendMessage("Dame una pista para empezar este laboratorio paso a paso.")}
          className="rounded-full border border-slate-700 bg-ink-900 px-2.5 py-1 text-[10px] font-semibold text-slate-300 hover:border-signal hover:text-signal transition"
        >
          Pista inicial
        </button>
        {evalResult && !evalResult.completed && (
          <button
            onClick={() =>
              sendMessage("¿Por qué fallaron mis checks en la evaluación y qué comando show debo revisar?")
            }
            className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[10px] font-semibold text-amber-300 hover:bg-amber-500/20 transition"
          >
            Analizar fallos ({evalResult.percentage}%)
          </button>
        )}
        <button
          onClick={() => sendMessage("¿Qué comandos de verificación me recomiendas ejecutar aquí?")}
          className="rounded-full border border-slate-700 bg-ink-900 px-2.5 py-1 text-[10px] font-semibold text-slate-300 hover:border-signal hover:text-signal transition"
        >
          Comandos show
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`rounded-xl p-3 text-xs ${
              m.role === "user"
                ? "ml-8 bg-signal text-ink-950 font-medium"
                : "mr-4 border border-slate-800 bg-[#0a101d] text-slate-200"
            }`}
          >
            {m.role === "user" ? (
              <p className="whitespace-pre-wrap">{m.content}</p>
            ) : (
              <div className="space-y-2">
                <article className="text-xs">
                  <MarkdownRenderer content={m.content} />
                </article>
                {m.provider && (
                  <div className="flex items-center gap-1 pt-1 border-t border-slate-800/80 font-mono text-[10px] text-slate-500">
                    <Cpu className="h-3 w-3 text-signal" />
                    <span>
                      {m.provider}
                      {m.model ? ` · ${m.model}` : ""}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 font-mono text-[11px] text-signal">
            <Sparkles className="h-3.5 w-3.5 animate-spin" />
            <span>Consultando al cerebro IA...</span>
          </div>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="flex items-center gap-2 border-t border-slate-800 bg-[#0a101d] p-3"
      >
        <input
          ref={inputRef}
          aria-label="Pregunta sobre este laboratorio"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Pregunta sobre este lab..."
          className="flex-1 rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-signal focus:outline-none"
        />
        <button
          type="submit"
          aria-label="Enviar pregunta"
          disabled={!input.trim() || loading}
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-signal text-ink-950 hover:bg-signal-dim disabled:opacity-40 transition"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
      </div>
    </div>
  );
}

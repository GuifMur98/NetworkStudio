"use client";

import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Bot, Send, Sparkles, X, Cpu } from "lucide-react";
import type { LabAddressing } from "@/lib/content";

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

      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("text/event-stream") && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let accumulated = "";
        let providerName = "";
        let modelName = "";
        let inserted = false;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line.startsWith("data:")) continue;
            try {
              const evt = JSON.parse(line.slice(5).trim());
              if (evt.provider) providerName = evt.provider;
              if (evt.model) modelName = evt.model;
              if (evt.delta) {
                accumulated += evt.delta;
                if (!inserted) {
                  inserted = true;
                  setMessages((prev) => [
                    ...prev,
                    {
                      role: "assistant",
                      content: accumulated,
                      provider: providerName,
                      model: modelName,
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
                        provider: providerName || last.provider,
                        model: modelName || last.model,
                      };
                    }
                    return next;
                  });
                }
              }
            } catch {
              // Ignorar fragmento SSE parcial
            }
          }
        }

        if (!inserted) {
          setMessages((prev) => [
            ...prev,
            {
              role: "assistant",
              content: accumulated || "No se pudo obtener respuesta del tutor.",
              provider: providerName || undefined,
              model: modelName || undefined,
            },
          ]);
        }
      } else {
        const data = await res.json();
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: data.reply || "No se pudo obtener respuesta del tutor.",
            provider: data.provider,
            model: data.model,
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
    <div className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-slate-700 bg-[#060911]/95 shadow-2xl backdrop-blur-xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 bg-[#0a101d] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-signal/30 bg-signal/15 text-signal">
            <Bot className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-white">Tutor IA Contextual del Lab</div>
            <div className="text-[10px] font-mono text-slate-400 truncate max-w-[260px]">
              {labTitle}
            </div>
          </div>
        </div>
        <button
          onClick={onClose}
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
                <article className="prose max-w-none text-xs">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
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
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Pregunta sobre este lab..."
          className="flex-1 rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-signal focus:outline-none"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-signal text-ink-950 hover:bg-signal-dim disabled:opacity-40 transition"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}

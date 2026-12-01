"use client";

import React, { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import {
  Bot,
  Send,
  User,
  Sparkles,
  RotateCcw,
  Settings2,
  RefreshCw,
  Check,
  Cpu,
  Save,
} from "lucide-react";

interface Message {
  role: "user" | "assistant";
  content: string;
  time: string;
  provider?: string;
  model?: string;
}

interface AiBrainConfig {
  provider: "auto" | "ollama" | "gemini" | "local";
  ollamaBaseUrl: string;
  ollamaModel: string;
  geminiModel: string;
  hasGeminiKey: boolean;
}

export default function AssistantPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: `¡Hola! Soy tu **Tutor Técnico de Redes NetworkStudio** especializado en CCNA 200-301, CCNA Security, CCNP, FortiGate y Linux.

¿En qué tema o laboratorio estás trabajando hoy? Puedo ayudarte a:
- Diagnosticar adyacencias caídas de **OSPF**, **EIGRP** o **BGP**.
- Explicar conceptos de **Switching**, **VLANs**, **STP**, **EtherChannel** y **HSRP**.
- Resolver dudas de **Subnetting**, cálculo de saltos y máscaras wildcard.
- Guiarte paso a paso en tus laboratorios de **GNS3** sin regalarte la respuesta de golpe.`,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Brain configurator state
  const [showBrainPanel, setShowBrainPanel] = useState(false);
  const [brainConfig, setBrainConfig] = useState<AiBrainConfig>({
    provider: "auto",
    ollamaBaseUrl: "http://localhost:11434",
    ollamaModel: "",
    geminiModel: "gemini-2.5-flash",
    hasGeminiKey: false,
  });
  const [ollamaModels, setOllamaModels] = useState<string[]>([]);
  const [ollamaStatus, setOllamaStatus] = useState<"unknown" | "online" | "offline">("unknown");
  const [ollamaError, setOllamaError] = useState<string | null>(null);
  const [detectingOllama, setDetectingOllama] = useState(false);
  const [savingBrain, setSavingBrain] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const detectOllama = async (urlOverride?: string) => {
    setDetectingOllama(true);
    setOllamaError(null);
    try {
      const target = urlOverride ?? brainConfig.ollamaBaseUrl;
      const res = await fetch(
        `/api/assistant/config?discover=ollama&ollamaUrl=${encodeURIComponent(target)}`
      );
      const data = await res.json();
      setOllamaStatus(data.ollamaOnline ? "online" : "offline");
      setOllamaModels(data.ollamaModels || []);
      if (data.ollamaError) setOllamaError(data.ollamaError);
      if (data.ollamaOnline && !brainConfig.ollamaModel && data.ollamaModels?.length > 0) {
        setBrainConfig((prev) => ({ ...prev, ollamaModel: data.ollamaModels[0] }));
      }
    } catch (e: any) {
      setOllamaStatus("offline");
      setOllamaError(e.message);
    } finally {
      setDetectingOllama(false);
    }
  };

  useEffect(() => {
    fetch("/api/assistant/config?discover=ollama")
      .then((r) => r.json())
      .then((d) => {
        if (d.provider) {
          setBrainConfig({
            provider: d.provider,
            ollamaBaseUrl: d.ollamaBaseUrl || "http://localhost:11434",
            ollamaModel: d.ollamaModel || "",
            geminiModel: d.geminiModel || "gemini-2.5-flash",
            hasGeminiKey: !!d.hasGeminiKey,
          });
        }
        setOllamaStatus(d.ollamaOnline ? "online" : "offline");
        setOllamaModels(d.ollamaModels || []);
        if (d.ollamaError) setOllamaError(d.ollamaError);
      })
      .catch(() => {});
  }, []);

  const handleSaveBrain = async () => {
    setSavingBrain(true);
    setSavedNotice(false);
    try {
      const res = await fetch("/api/assistant/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(brainConfig),
      });
      const data = await res.json();
      if (data.config) setBrainConfig(data.config);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } finally {
      setSavingBrain(false);
    }
  };

  const handleSend = async (textToSend?: string) => {
    const text = textToSend || input;
    if (!text.trim() || loading) return;

    const userMsg: Message = {
      role: "user",
      content: text,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          conversationHistory: messages.slice(-6).map((m) => ({
            sender: m.role,
            text: m.content,
          })),
        }),
      });
      const data = await res.json();

      const botMsg: Message = {
        role: "assistant",
        content: data.reply || "Lo siento, no pude procesar la consulta.",
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        provider: data.provider,
        model: data.model,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `Error al contactar al tutor: ${err.message}`,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const suggestionChips = [
    "¿Cómo solucionar OSPF en estado ExStart?",
    "¿Cuál es la diferencia entre NAT dinámico y PAT?",
    "¿Por qué STP bloquea un puerto y cómo forzar el Root Bridge?",
    "¿Cómo configurar una ruta por defecto en IPv6?",
    "Explícame cómo calcular una máscara Wildcard para ACLs",
  ];

  const activeBrainLabel =
    brainConfig.provider === "ollama"
      ? `Ollama · ${brainConfig.ollamaModel || "auto"}`
      : brainConfig.provider === "gemini"
      ? `Gemini · ${brainConfig.geminiModel}`
      : brainConfig.provider === "local"
      ? "Offline Heurístico"
      : `Auto (${ollamaStatus === "online" ? "Ollama" : brainConfig.hasGeminiKey ? "Gemini" : "Offline"})`;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-ink-800 pb-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-signal/30 bg-signal/10 px-3 py-1 text-xs font-semibold text-signal">
            <Bot className="h-3.5 w-3.5" />
            Tutor Inteligente de Redes · {activeBrainLabel}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-1">
            Asistente IA para Certificación Cisco CCNA
          </h1>
          <p className="text-xs sm:text-sm text-slate-300">
            Orientación pedagógica en tiempo real con soporte para IA local (Ollama) o en la nube (Google Gemini).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowBrainPanel((s) => !s)}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              showBrainPanel
                ? "border-signal bg-signal/15 text-signal"
                : "border-ink-700 bg-ink-800 text-slate-200 hover:border-signal"
            }`}
          >
            <Settings2 className="h-3.5 w-3.5" />
            Configurar Cerebro IA
          </button>

          <button
            onClick={() =>
              setMessages([
                {
                  role: "assistant",
                  content: "Conversación reiniciada. ¿En qué tema de redes te gustaría profundizar?",
                  time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                },
              ])
            }
            className="flex items-center gap-1.5 rounded-lg border border-ink-700 bg-ink-800 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white transition"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Limpiar
          </button>
        </div>
      </div>

      {/* Configurador del Cerebro IA */}
      {showBrainPanel && (
        <div className="noc-panel rounded-2xl p-5 border border-signal/30 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Cpu className="h-4 w-4 text-signal" />
              Motor / Cerebro del Asistente IA
            </div>
            <div className="flex items-center gap-2 text-[11px] font-mono">
              <span
                className={`rounded-full px-2.5 py-0.5 ${
                  ollamaStatus === "online"
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "bg-slate-800 text-slate-400"
                }`}
              >
                Ollama: {ollamaStatus === "online" ? `Online (${ollamaModels.length} modelos)` : "Offline / No detectado"}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 ${
                  brainConfig.hasGeminiKey
                    ? "bg-cyan-500/15 text-cyan-300"
                    : "bg-slate-800 text-slate-400"
                }`}
              >
                Gemini Key: {brainConfig.hasGeminiKey ? "Configurada" : "Sin API Key"}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <label className="font-mono text-[11px] text-slate-400">
                Proveedor Activo
              </label>
              <select
                value={brainConfig.provider}
                onChange={(e) =>
                  setBrainConfig((prev) => ({
                    ...prev,
                    provider: e.target.value as AiBrainConfig["provider"],
                  }))
                }
                className="w-full rounded-lg border border-slate-700 bg-[#05080f] px-3 py-2 text-xs text-white focus:border-signal focus:outline-none"
              >
                <option value="auto">Auto (Ollama Local → Gemini → Offline)</option>
                <option value="ollama">Ollama Local (Privado / Sin costo)</option>
                <option value="gemini">Google Gemini API</option>
                <option value="local">Solo Heurístico Offline (Sin LLM)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-mono text-[11px] text-slate-400">
                Modelo Google Gemini (cuando aplique)
              </label>
              <select
                value={brainConfig.geminiModel}
                onChange={(e) =>
                  setBrainConfig((prev) => ({ ...prev, geminiModel: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-700 bg-[#05080f] px-3 py-2 text-xs font-mono text-white focus:border-signal focus:outline-none"
              >
                <option value="gemini-2.5-flash">gemini-2.5-flash (Recomendado)</option>
                <option value="gemini-2.5-pro">gemini-2.5-pro</option>
                <option value="gemini-2.0-flash">gemini-2.0-flash</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-mono text-[11px] text-slate-400">
                URL del Servidor Ollama
              </label>
              <div className="flex gap-2">
                <input
                  value={brainConfig.ollamaBaseUrl}
                  onChange={(e) =>
                    setBrainConfig((prev) => ({ ...prev, ollamaBaseUrl: e.target.value }))
                  }
                  placeholder="http://localhost:11434"
                  className="flex-1 rounded-lg border border-slate-700 bg-[#05080f] px-3 py-2 font-mono text-xs text-white focus:border-signal focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => detectOllama(brainConfig.ollamaBaseUrl)}
                  disabled={detectingOllama}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-ink-900 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-signal hover:text-signal transition shrink-0"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${detectingOllama ? "animate-spin" : ""}`} />
                  Detectar Modelos
                </button>
              </div>
              {ollamaError && ollamaStatus !== "online" && (
                <p className="text-[10px] text-amber-400 font-mono">
                  Nota: {ollamaError}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="font-mono text-[11px] text-slate-400">
                Modelo Ollama Local
              </label>
              {ollamaModels.length > 0 ? (
                <select
                  value={brainConfig.ollamaModel}
                  onChange={(e) =>
                    setBrainConfig((prev) => ({ ...prev, ollamaModel: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-700 bg-[#05080f] px-3 py-2 font-mono text-xs text-white focus:border-signal focus:outline-none"
                >
                  <option value="">(Primer modelo disponible)</option>
                  {ollamaModels.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  value={brainConfig.ollamaModel}
                  onChange={(e) =>
                    setBrainConfig((prev) => ({ ...prev, ollamaModel: e.target.value }))
                  }
                  placeholder="Ej: llama3.1:8b, qwen2.5:14b, deepseek-r1:8b"
                  className="w-full rounded-lg border border-slate-700 bg-[#05080f] px-3 py-2 font-mono text-xs text-white focus:border-signal focus:outline-none"
                />
              )}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-800">
            <span className="text-[11px] text-slate-400">
              Para usar IA 100% local, inicia Ollama (<code className="text-signal">ollama serve</code>) y descarga un modelo (<code className="text-signal">ollama pull llama3.1</code>).
            </span>
            <button
              onClick={handleSaveBrain}
              disabled={savingBrain}
              className="flex items-center gap-1.5 rounded-xl bg-signal px-4 py-2 text-xs font-bold text-ink-950 hover:bg-signal-dim transition shrink-0"
            >
              {savedNotice ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
              {savedNotice ? "¡Guardado!" : savingBrain ? "Guardando..." : "Guardar Cerebro"}
            </button>
          </div>
        </div>
      )}

      {/* Chat Container */}
      <div className="flex flex-col h-[560px] rounded-2xl border border-ink-800 bg-ink-900/80 shadow-2xl overflow-hidden backdrop-blur-md">
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {messages.map((m, idx) => {
            const isUser = m.role === "user";
            return (
              <div
                key={idx}
                className={`flex gap-3 max-w-[85%] ${
                  isUser ? "ml-auto flex-row-reverse" : "mr-auto"
                }`}
              >
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    isUser
                      ? "bg-slate-700 text-slate-200"
                      : "bg-signal/20 text-signal border border-signal/30"
                  }`}
                >
                  {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                </div>

                <div className="space-y-1">
                  <div
                    className={`rounded-2xl p-4 text-xs sm:text-sm ${
                      isUser
                        ? "bg-signal text-ink-950 font-medium"
                        : "bg-ink-950 border border-ink-800 text-slate-200"
                    }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap">{m.content}</p>
                    ) : (
                      <article className="prose max-w-none text-xs sm:text-sm">
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          rehypePlugins={[rehypeHighlight]}
                        >
                          {m.content}
                        </ReactMarkdown>
                      </article>
                    )}
                  </div>
                  <div
                    className={`text-[10px] font-mono text-slate-500 px-1 flex items-center gap-2 ${
                      isUser ? "justify-end" : "justify-start"
                    }`}
                  >
                    <span>{m.time}</span>
                    {m.provider && (
                      <span className="rounded bg-slate-800/80 px-1.5 py-0.5 text-[9px] text-signal">
                        {m.provider}
                        {m.model ? ` · ${m.model}` : ""}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-signal font-mono">
              <Sparkles className="h-4 w-4 animate-spin" />
              <span>El tutor está analizando la topología y preparando la respuesta...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggestion Chips */}
        <div className="border-t border-ink-800/80 bg-ink-950/60 px-4 py-2 overflow-x-auto flex items-center gap-2">
          {suggestionChips.map((chip, i) => (
            <button
              key={i}
              onClick={() => handleSend(chip)}
              className="shrink-0 rounded-full border border-ink-700 bg-ink-900 px-3 py-1 text-[11px] text-slate-300 hover:border-signal hover:text-signal transition"
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Input bar */}
        <div className="border-t border-ink-800 bg-ink-950 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pregúntale al tutor sobre OSPF, VLANs, ACLs, STP, comandos Cisco..."
              className="flex-1 rounded-xl border border-ink-700 bg-ink-900 px-4 py-3 text-xs sm:text-sm text-white placeholder-slate-500 focus:border-signal focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-signal text-ink-950 hover:bg-signal-dim shadow-glow transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

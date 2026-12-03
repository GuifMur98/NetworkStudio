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
  KeyRound,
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

const FALLBACK_GEMINI_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.5-pro",
  "gemini-2.0-flash",
];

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
  const [geminiApiKeyInput, setGeminiApiKeyInput] = useState("");
  const [ollamaModels, setOllamaModels] = useState<string[]>([]);
  const [ollamaStatus, setOllamaStatus] = useState<"unknown" | "online" | "offline">("unknown");
  const [ollamaError, setOllamaError] = useState<string | null>(null);
  const [geminiModels, setGeminiModels] = useState<string[]>(FALLBACK_GEMINI_MODELS);
  const [geminiStatus, setGeminiStatus] = useState<"unknown" | "api" | "fallback">("unknown");
  const [geminiError, setGeminiError] = useState<string | null>(null);
  const [detectingTarget, setDetectingTarget] = useState<"all" | "ollama" | "gemini" | null>(null);
  const [savingBrain, setSavingBrain] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const applyDiscoveryResponse = (d: any) => {
    if (d.provider) {
      setBrainConfig({
        provider: d.provider,
        ollamaBaseUrl: d.ollamaBaseUrl || "http://localhost:11434",
        ollamaModel: d.ollamaModel || "",
        geminiModel: d.geminiModel || "gemini-2.5-flash",
        hasGeminiKey: !!d.hasGeminiKey,
      });
    }
    if (typeof d.ollamaOnline === "boolean") {
      setOllamaStatus(d.ollamaOnline ? "online" : "offline");
      const oList: string[] = Array.isArray(d.ollamaModels) ? d.ollamaModels : [];
      setOllamaModels(oList);
      setOllamaError(d.ollamaError || null);
      if (d.ollamaOnline && oList.length > 0) {
        setBrainConfig((prev) => ({
          ...prev,
          ollamaModel: prev.ollamaModel || oList[0],
        }));
      }
    }
    if (Array.isArray(d.geminiModels)) {
      const gList: string[] = d.geminiModels.length > 0 ? d.geminiModels : FALLBACK_GEMINI_MODELS;
      setGeminiModels(gList);
      setGeminiStatus(d.geminiModelsSource === "api" && d.geminiOnline ? "api" : "fallback");
      setGeminiError(d.geminiError || null);
      setBrainConfig((prev) => ({
        ...prev,
        geminiModel:
          prev.geminiModel && gList.includes(prev.geminiModel)
            ? prev.geminiModel
            : gList[0] || prev.geminiModel,
      }));
    }
  };

  const discoverModels = async (target: "all" | "ollama" | "gemini" = "all") => {
    setDetectingTarget(target);
    if (target !== "gemini") setOllamaError(null);
    if (target !== "ollama") setGeminiError(null);
    try {
      const res = await fetch("/api/assistant/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "discover",
          target,
          ollamaBaseUrl: brainConfig.ollamaBaseUrl,
          geminiApiKey: geminiApiKeyInput.trim() || undefined,
        }),
      });
      const data = await res.json();
      applyDiscoveryResponse(data);
    } catch (e: any) {
      if (target !== "gemini") {
        setOllamaStatus("offline");
        setOllamaError(e.message);
      }
      if (target !== "ollama") {
        setGeminiError(e.message);
      }
    } finally {
      setDetectingTarget(null);
    }
  };

  useEffect(() => {
    fetch("/api/assistant/config?discover=all")
      .then((r) => r.json())
      .then((d) => applyDiscoveryResponse(d))
      .catch(() => {});

    fetch("/api/assistant?sessionId=main-assistant")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.messages) && d.messages.length > 0) {
          setMessages(
            d.messages.map((m: any) => ({
              role: m.role === "user" ? "user" : "assistant",
              content: m.content,
              time: m.created_at
                ? new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                : "Prev",
              provider: m.provider || undefined,
              model: m.model || undefined,
            }))
          );
        }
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
        body: JSON.stringify({
          ...brainConfig,
          geminiApiKey: geminiApiKeyInput.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (data.config) setBrainConfig(data.config);
      if (geminiApiKeyInput.trim()) {
        setGeminiApiKeyInput("");
        await discoverModels("gemini");
      }
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } finally {
      setSavingBrain(false);
    }
  };

  const handleSend = async (textToSend?: string) => {
    const text = textToSend || input;
    if (!text.trim() || loading) return;

    const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const userMsg: Message = {
      role: "user",
      content: text,
      time: nowTime,
    };

    const historySnapshot = messages.slice(-6).map((m) => ({
      sender: m.role,
      text: m.content,
    }));

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          sessionId: "main-assistant",
          stream: true,
          conversationHistory: historySnapshot,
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
                      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                      provider: providerName || undefined,
                      model: modelName || undefined,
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
              content: accumulated || "Lo siento, no pude procesar la consulta.",
              time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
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
            content: data.reply || "Lo siento, no pude procesar la consulta.",
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            provider: data.provider,
            model: data.model,
          },
        ]);
      }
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
    "Diferencia entre NAT dinámico y PAT",
    "¿Por qué STP bloquea un puerto?",
    "Ruta por defecto en IPv6",
    "Calcular máscara Wildcard para ACLs",
  ];

  const geminiSelectOptions = Array.from(
    new Set([
      ...(brainConfig.geminiModel ? [brainConfig.geminiModel] : []),
      ...geminiModels,
    ])
  );

  const ollamaSelectOptions = Array.from(
    new Set([
      ...(brainConfig.ollamaModel ? [brainConfig.ollamaModel] : []),
      ...ollamaModels,
    ])
  );

  const activeBrainLabel =
    brainConfig.provider === "ollama"
      ? `Ollama · ${brainConfig.ollamaModel || "auto"}`
      : brainConfig.provider === "gemini"
      ? `Gemini · ${brainConfig.geminiModel}`
      : brainConfig.provider === "local"
      ? "Offline Heurístico"
      : `Auto (${ollamaStatus === "online" ? "Ollama" : brainConfig.hasGeminiKey ? "Gemini" : "Offline"})`;

  return (
    <div className="mx-auto w-full max-w-6xl overflow-x-hidden px-4 py-6 sm:px-6 lg:px-8 space-y-4">
      {/* Header */}
      <div className="noc-panel rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0 space-y-1.5">
          <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-signal/30 bg-signal/10 px-3 py-1 font-mono text-[11px] font-semibold text-signal max-w-full">
            <Bot className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Tutor Técnico IA · {activeBrainLabel}</span>
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-white tracking-tight">
            Asistente IA para Redes, Seguridad &amp; Linux
          </h1>
          <p className="text-xs sm:text-sm text-slate-300">
            Orientación paso a paso con streaming SSE y autodescubrimiento de modelos Ollama y Google Gemini.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => setShowBrainPanel((s) => !s)}
            className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              showBrainPanel
                ? "border-signal bg-signal/15 text-signal"
                : "border-slate-700 bg-[#05080f] text-slate-200 hover:border-signal hover:text-signal"
            }`}
          >
            <Settings2 className="h-3.5 w-3.5" />
            Configurar Cerebro IA
          </button>

          <button
            onClick={() => {
              fetch("/api/assistant?sessionId=main-assistant", { method: "DELETE" }).catch(() => {});
              setMessages([
                {
                  role: "assistant",
                  content: "Conversación reiniciada. ¿En qué tema de redes te gustaría profundizar?",
                  time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                },
              ]);
            }}
            className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#05080f] px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-white transition"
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
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
              <span
                className={`rounded-full px-2.5 py-0.5 ${
                  ollamaStatus === "online"
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "bg-slate-800 text-slate-400"
                }`}
              >
                Ollama: {ollamaStatus === "online" ? `Online (${ollamaModels.length} modelos)` : "Offline"}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 ${
                  geminiStatus === "api"
                    ? "bg-cyan-500/15 text-cyan-300"
                    : brainConfig.hasGeminiKey
                    ? "bg-amber-500/15 text-amber-300"
                    : "bg-slate-800 text-slate-400"
                }`}
              >
                Gemini: {geminiStatus === "api" ? `API (${geminiModels.length} modelos)` : brainConfig.hasGeminiKey ? "Key guardada" : "Sin API Key"}
              </span>
              <button
                type="button"
                onClick={() => discoverModels("all")}
                disabled={detectingTarget !== null}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#05080f] px-2.5 py-1 text-[11px] text-slate-200 hover:border-signal hover:text-signal transition"
              >
                <RefreshCw className={`h-3 w-3 ${detectingTarget ? "animate-spin" : ""}`} />
                Autodetectar Todo
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5 min-w-0">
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
                className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 text-xs text-white focus:border-signal focus:outline-none"
              >
                <option value="auto">Auto (Ollama Local → Gemini → Offline)</option>
                <option value="ollama">Ollama Local (Privado / Sin costo)</option>
                <option value="gemini">Google Gemini API</option>
                <option value="local">Solo Heurístico Offline (Sin LLM)</option>
              </select>
            </div>

            <div className="space-y-1.5 min-w-0">
              <label className="font-mono text-[11px] text-slate-400">
                Modelo Google Gemini {geminiStatus === "api" ? `(${geminiModels.length} disponibles)` : "(catálogo base)"}
              </label>
              <div className="flex gap-2 min-w-0">
                <select
                  value={brainConfig.geminiModel}
                  onChange={(e) =>
                    setBrainConfig((prev) => ({ ...prev, geminiModel: e.target.value }))
                  }
                  className="flex-1 min-w-0 rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 font-mono text-xs text-white focus:border-signal focus:outline-none"
                >
                  {geminiSelectOptions.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => discoverModels("gemini")}
                  disabled={detectingTarget !== null}
                  title="Consultar modelos disponibles en Gemini API"
                  className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 text-xs font-semibold text-slate-200 hover:border-signal hover:text-signal transition shrink-0"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${detectingTarget === "gemini" ? "animate-spin" : ""}`} />
                  Gemini
                </button>
              </div>
              {geminiError && (
                <p className="text-[10px] text-amber-400 font-mono truncate">{geminiError}</p>
              )}
            </div>

            <div className="space-y-1.5 min-w-0">
              <label className="font-mono text-[11px] text-slate-400">
                URL del Servidor Ollama
              </label>
              <div className="flex gap-2 min-w-0">
                <input
                  value={brainConfig.ollamaBaseUrl}
                  onChange={(e) =>
                    setBrainConfig((prev) => ({ ...prev, ollamaBaseUrl: e.target.value }))
                  }
                  placeholder="http://localhost:11434"
                  className="flex-1 min-w-0 rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 font-mono text-xs text-white focus:border-signal focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => discoverModels("ollama")}
                  disabled={detectingTarget !== null}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 text-xs font-semibold text-slate-200 hover:border-signal hover:text-signal transition shrink-0"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${detectingTarget === "ollama" ? "animate-spin" : ""}`} />
                  Ollama
                </button>
              </div>
              {ollamaError && ollamaStatus !== "online" && (
                <p className="text-[10px] text-amber-400 font-mono truncate">
                  Nota: {ollamaError}
                </p>
              )}
            </div>

            <div className="space-y-1.5 min-w-0">
              <label className="font-mono text-[11px] text-slate-400">
                Modelo Ollama Instalado
              </label>
              {ollamaSelectOptions.length > 0 ? (
                <select
                  value={brainConfig.ollamaModel}
                  onChange={(e) =>
                    setBrainConfig((prev) => ({ ...prev, ollamaModel: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 font-mono text-xs text-white focus:border-signal focus:outline-none"
                >
                  <option value="">(Primer modelo disponible)</option>
                  {ollamaSelectOptions.map((m) => (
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
                  placeholder="Ej: llama3.1:8b, qwen2.5:14b"
                  className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 font-mono text-xs text-white focus:border-signal focus:outline-none"
                />
              )}
            </div>

            <div className="md:col-span-2 space-y-1.5 min-w-0">
              <label className="flex items-center gap-1.5 font-mono text-[11px] text-slate-400">
                <KeyRound className="h-3 w-3 text-signal" />
                Google Gemini API Key (opcional — pega una key y haz clic fuera para descubrir modelos)
              </label>
              <input
                type="password"
                value={geminiApiKeyInput}
                onChange={(e) => setGeminiApiKeyInput(e.target.value)}
                onBlur={() => {
                  if (geminiApiKeyInput.trim()) discoverModels("gemini");
                }}
                placeholder={
                  brainConfig.hasGeminiKey
                    ? "•••••••• (API Key configurada — escribe solo para cambiar)"
                    : "AIza..."
                }
                className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 font-mono text-xs text-white focus:border-signal focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
            <span className="text-[11px] text-slate-400">
              Para usar IA local, inicia Ollama (<code className="text-signal">ollama serve</code>) y descarga un modelo (<code className="text-signal">ollama pull llama3.1</code>).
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
      <div className="flex flex-col h-[calc(100vh-270px)] min-h-[460px] max-h-[700px] w-full rounded-2xl border border-ink-800 bg-ink-900/85 shadow-2xl overflow-hidden backdrop-blur-md">
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-5 space-y-4">
          {messages.map((m, idx) => {
            const isUser = m.role === "user";
            return (
              <div
                key={idx}
                className={`flex gap-3 max-w-[94%] sm:max-w-[85%] min-w-0 ${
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

                <div className="space-y-1 min-w-0 flex-1">
                  <div
                    className={`min-w-0 overflow-hidden break-words rounded-2xl p-3.5 sm:p-4 text-xs sm:text-sm ${
                      isUser
                        ? "bg-signal text-ink-950 font-medium"
                        : "bg-ink-950 border border-ink-800 text-slate-200"
                    }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap break-words">{m.content}</p>
                    ) : (
                      <article className="prose assistant-prose min-w-0 max-w-full text-xs sm:text-sm [&_pre]:max-w-full [&_pre]:overflow-x-auto [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto [&_code]:break-words">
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
                    className={`text-[10px] font-mono text-slate-500 px-1 flex flex-wrap items-center gap-2 ${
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
              <Sparkles className="h-4 w-4 animate-spin shrink-0" />
              <span>El tutor está analizando la consulta en tiempo real...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggestion Chips (wrap cleanly, zero horizontal scrollbar) */}
        <div className="border-t border-ink-800/80 bg-ink-950/60 px-4 py-2.5 flex flex-wrap items-center gap-1.5">
          {suggestionChips.map((chip, i) => (
            <button
              key={i}
              onClick={() => handleSend(chip)}
              className="rounded-full border border-ink-700 bg-ink-900 px-3 py-1 text-[11px] text-slate-300 hover:border-signal hover:text-signal transition text-left"
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Input bar */}
        <div className="border-t border-ink-800 bg-ink-950 p-3 sm:p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2 min-w-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pregúntale al tutor sobre OSPF, VLANs, FortiGate, BGP, Linux..."
              className="flex-1 min-w-0 rounded-xl border border-ink-700 bg-ink-900 px-4 py-2.5 sm:py-3 text-xs sm:text-sm text-white placeholder-slate-500 focus:border-signal focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl bg-signal text-ink-950 hover:bg-signal-dim shadow-glow transition disabled:opacity-40 disabled:cursor-not-allowed"
              aria-label="Enviar consulta"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

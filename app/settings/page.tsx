"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Settings,
  Server,
  Bot,
  Database,
  Download,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Save,
  RotateCcw,
  Wrench,
  Rocket,
  ExternalLink,
  ArrowUpCircle,
  Copy,
  Check,
  Lock,
} from "lucide-react";
import type { NetworkStudioDesktopBridge } from "@/lib/desktop-bridge";
import {
  getSavedExternalConsoleTemplate,
  saveExternalConsoleTemplate,
} from "@/lib/external-console";

declare global {
  interface Window {
    networkstudioDesktop?: NetworkStudioDesktopBridge;
  }
}

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Settings form
  const [gns3Host, setGns3Host] = useState("http://localhost:80");
  const [gns3User, setGns3User] = useState("admin");
  const [gns3Pass, setGns3Pass] = useState("");
  const [hasGns3Pass, setHasGns3Pass] = useState(false);
  const [ovaDownloadUrl, setOvaDownloadUrl] = useState("");
  const [aiProvider, setAiProvider] = useState<"auto" | "ollama" | "gemini" | "local">("auto");
  const [ollamaBaseUrl, setOllamaBaseUrl] = useState("http://localhost:11434");
  const [ollamaModel, setOllamaModel] = useState("");
  const [geminiModel, setGeminiModel] = useState("gemini-2.5-flash");
  const [geminiApiKey, setGeminiApiKey] = useState("");
  const [hasGeminiKey, setHasGeminiKey] = useState(false);
  const [githubRepo, setGithubRepo] = useState("GuifMur98/NetworkStudio");
  const [externalConsoleCmd, setExternalConsoleCmd] = useState("");
  const [syncEnvFile, setSyncEnvFile] = useState(false);

  // Meta
  const [dbPath, setDbPath] = useState("");
  const [isPackaged, setIsPackaged] = useState(false);
  const [sources, setSources] = useState<Record<string, string>>({});

  // Tests & Tools
  const [testingGns3, setTestingGns3] = useState(false);
  const [gns3Test, setGns3Test] = useState<any>(null);
  const [repairingTpls, setRepairingTpls] = useState(false);
  const [tplResults, setTplResults] = useState<any[]>([]);
  const [ollamaModels, setOllamaModels] = useState<string[]>([]);
  const [ollamaOnline, setOllamaOnline] = useState<boolean | null>(null);
  const [detectingOllama, setDetectingOllama] = useState(false);
  const [geminiModels, setGeminiModels] = useState<string[]>([
    "gemini-2.5-flash",
    "gemini-2.5-pro",
    "gemini-2.0-flash",
  ]);
  const [geminiOnline, setGeminiOnline] = useState<boolean | null>(null);
  const [geminiModelsSource, setGeminiModelsSource] = useState<"api" | "fallback">("fallback");
  const [geminiError, setGeminiError] = useState<string | null>(null);
  const [detectingGemini, setDetectingGemini] = useState(false);
  const [copiedField, setCopiedField] = useState<"ova" | "repo" | null>(null);

  // Updates
  const [checkingUpdates, setCheckingUpdates] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<any>(null);
  const [desktopUpdateState, setDesktopUpdateState] = useState<string | null>(null);

  const copyReadOnly = async (field: "ova" | "repo", val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedField(field);
      setTimeout(() => setCopiedField((prev) => (prev === field ? null : prev)), 2000);
    } catch {}
  };

  const applyAiDiscovery = (d: any) => {
    if (typeof d.ollamaOnline === "boolean") {
      setOllamaOnline(d.ollamaOnline);
      const list: string[] = Array.isArray(d.ollamaModels) ? d.ollamaModels : [];
      setOllamaModels(list);
      if (d.ollamaOnline && list.length > 0) {
        setOllamaModel((prev) => prev || list[0]);
      }
    }
    if (Array.isArray(d.geminiModels)) {
      const gList: string[] =
        d.geminiModels.length > 0
          ? d.geminiModels
          : ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-2.0-flash"];
      setGeminiModels(gList);
      setGeminiOnline(typeof d.geminiOnline === "boolean" ? d.geminiOnline : null);
      setGeminiModelsSource(d.geminiModelsSource === "api" ? "api" : "fallback");
      setGeminiError(d.geminiError || null);
      setGeminiModel((prev) => (prev && gList.includes(prev) ? prev : gList[0] || prev));
    }
  };

  const loadConfig = async () => {
    setLoading(true);
    try {
      const [sRes, uRes, aiRes] = await Promise.all([
        fetch("/api/settings"),
        fetch("/api/updates"),
        fetch("/api/assistant/config?discover=all"),
      ]);
      const s = await sRes.json();
      setGns3Host(s.gns3Host || "http://localhost:80");
      setGns3User(s.gns3User || "admin");
      setHasGns3Pass(!!s.hasGns3Pass);
      setOvaDownloadUrl(s.ovaDownloadUrl || "");
      setAiProvider(s.aiProvider || "auto");
      setOllamaBaseUrl(s.ollamaBaseUrl || "http://localhost:11434");
      setOllamaModel(s.ollamaModel || "");
      setGeminiModel(s.geminiModel || "gemini-2.5-flash");
      setHasGeminiKey(!!s.hasGeminiKey);
      setGithubRepo(s.githubRepo || "GuifMur98/NetworkStudio");
      setDbPath(s.dbPath || "");
      setIsPackaged(!!s.isPackaged);
      setSources(s.sources || {});
      setUpdateInfo(await uRes.json());
      if (aiRes.ok) applyAiDiscovery(await aiRes.json());
    } catch {} finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConfig();
    setExternalConsoleCmd(getSavedExternalConsoleTemplate());
    const unsub = window.networkstudioDesktop?.onUpdateStatus?.((st: any) => {
      setDesktopUpdateState(st?.message || JSON.stringify(st));
    });
    return () => {
      if (typeof unsub === "function") unsub();
    };
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setSaveMsg(null);
    setErrorMsg(null);
    try {
      saveExternalConsoleTemplate(externalConsoleCmd);
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gns3Host,
          gns3User,
          gns3Pass: gns3Pass || undefined,
          aiProvider,
          ollamaBaseUrl,
          ollamaModel,
          geminiModel,
          geminiApiKey: geminiApiKey || undefined,
          setupCompleted: true,
          syncEnvFile,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "Error guardando configuración");
      setGns3Pass("");
      setGeminiApiKey("");
      if (data.config) {
        setHasGns3Pass(!!data.config.hasGns3Pass);
        setHasGeminiKey(!!data.config.hasGeminiKey);
        setSources(data.config.sources || {});
      }
      setSaveMsg(
        data.syncedEnvPath
          ? `Configuración aplicada en vivo en SQLite y sincronizada a ${data.syncedEnvPath}.`
          : "Configuración guardada y aplicada en caliente en SQLite."
      );
    } catch (e: any) {
      setErrorMsg(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleTestGns3 = async () => {
    setTestingGns3(true);
    setGns3Test(null);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "test_gns3", gns3Host, gns3User, gns3Pass }),
      });
      setGns3Test(await res.json());
    } catch (e: any) {
      setGns3Test({ online: false, error: e.message });
    } finally {
      setTestingGns3(false);
    }
  };

  const handleRepairTemplates = async () => {
    setRepairingTpls(true);
    try {
      const res = await fetch("/api/gns3/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gns3Host, gns3User, gns3Pass, applyRepairs: true }),
      });
      const data = await res.json();
      setTplResults(data.results || []);
      if (data.online) {
        setGns3Test({
          online: true,
          version: data.version,
          templatesCount: data.results?.length,
        });
      }
    } finally {
      setRepairingTpls(false);
    }
  };

  const handleDetectOllama = async () => {
    setDetectingOllama(true);
    try {
      const res = await fetch("/api/assistant/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "discover",
          target: "ollama",
          ollamaBaseUrl,
        }),
      });
      const d = await res.json();
      applyAiDiscovery(d);
    } finally {
      setDetectingOllama(false);
    }
  };

  const handleDetectGemini = async () => {
    setDetectingGemini(true);
    setGeminiError(null);
    try {
      const res = await fetch("/api/assistant/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "discover",
          target: "gemini",
          geminiApiKey: geminiApiKey.trim() || undefined,
        }),
      });
      const d = await res.json();
      applyAiDiscovery(d);
    } finally {
      setDetectingGemini(false);
    }
  };

  const handleResetEnv = async () => {
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reset_env" }),
    });
    if (res.ok) {
      await loadConfig();
      setSaveMsg("Configuración restablecida a los valores base de .env / predeterminados.");
    }
  };

  const handleCheckUpdates = async () => {
    setCheckingUpdates(true);
    try {
      const res = await fetch("/api/updates");
      setUpdateInfo(await res.json());
      if (window.networkstudioDesktop?.checkForUpdates) {
        const desktopRes = await window.networkstudioDesktop.checkForUpdates();
        if (desktopRes?.message) setDesktopUpdateState(desktopRes.message);
      }
    } finally {
      setCheckingUpdates(false);
    }
  };

  const handleDesktopInstallUpdate = async () => {
    if (!window.networkstudioDesktop?.downloadAndInstallUpdate) return;
    setDesktopUpdateState("Iniciando descarga de actualización...");
    const res = await window.networkstudioDesktop.downloadAndInstallUpdate();
    if (res?.message) setDesktopUpdateState(res.message);
  };

  const sourceBadge = (key: string) => {
    const src = sources[key] || "default";
    return (
      <span
        className={`rounded px-1.5 py-0.5 font-mono text-[9px] uppercase ${
          src === "sqlite"
            ? "bg-signal/15 text-signal"
            : src === "env"
            ? "bg-cyan-500/15 text-cyan-300"
            : "bg-slate-800 text-slate-400"
        }`}
      >
        {src}
      </span>
    );
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Header */}
      <div className="noc-panel rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-signal/30 bg-signal/10 px-3 py-1 font-mono text-[11px] font-semibold text-signal">
            <Settings className="h-3.5 w-3.5" />
            CONFIGURACIÓN DE ENTORNO (.ENV) Y ACTUALIZACIONES
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-2">
            Conexiones, Variables y Versiones
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Administra GNS3, credenciales, modelos IA y actualizaciones de GitHub sin necesidad de editar archivos en consola.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href="/setup"
            className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#05080f] px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-signal hover:text-signal transition"
          >
            <Rocket className="h-3.5 w-3.5" />
            Re-ejecutar Wizard
          </Link>

          <button
            onClick={handleSave}
            disabled={saving || loading}
            className="flex items-center gap-2 rounded-xl bg-signal px-5 py-2.5 text-xs font-bold text-ink-950 hover:bg-signal-dim shadow-glow transition disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? "Guardando..." : "Guardar Todo"}
          </button>
        </div>
      </div>

      {saveMsg && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/20 p-3.5 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{saveMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/20 p-3.5 text-xs text-rose-300 flex items-center gap-2">
          <XCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 1. GNS3 Connection & Templates */}
      <div className="noc-panel rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Server className="h-4 w-4 text-signal" />
            1. Servidor GNS3 y Plantillas QEMU
          </h2>
          <div className="flex items-center gap-2">
            <button
              onClick={handleTestGns3}
              disabled={testingGns3}
              className="flex items-center gap-1.5 rounded-lg border border-signal/40 bg-signal/10 px-3 py-1.5 text-xs font-bold text-signal hover:bg-signal/20 transition"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${testingGns3 ? "animate-spin" : ""}`} />
              Probar Conexión
            </button>
            <button
              onClick={handleRepairTemplates}
              disabled={repairingTpls}
              className="flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20 transition"
            >
              <Wrench className={`h-3.5 w-3.5 ${repairingTpls ? "animate-spin" : ""}`} />
              Verificar / Reparar 5 Plantillas
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="space-y-1.5">
            <label className="flex items-center justify-between font-mono text-slate-400">
              <span>GNS3_HOST</span>
              {sourceBadge("gns3Host")}
            </label>
            <input
              value={gns3Host}
              onChange={(e) => setGns3Host(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 font-mono text-white focus:border-signal focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="flex items-center justify-between font-mono text-slate-400">
              <span>GNS3_USER</span>
              {sourceBadge("gns3User")}
            </label>
            <input
              value={gns3User}
              onChange={(e) => setGns3User(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 font-mono text-white focus:border-signal focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="flex items-center justify-between font-mono text-slate-400">
              <span>GNS3_PASS</span>
              {sourceBadge("gns3Pass")}
            </label>
            <input
              type="password"
              value={gns3Pass}
              onChange={(e) => setGns3Pass(e.target.value)}
              placeholder={hasGns3Pass ? "•••••••• (guardada)" : "Sin contraseña"}
              className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 font-mono text-white focus:border-signal focus:outline-none"
            />
          </div>

          <div className="md:col-span-3 space-y-1.5">
            <label className="flex items-center justify-between font-mono text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                OVA_DOWNLOAD_URL (GNS3 VM .ova)
                <span className="inline-flex items-center gap-1 rounded bg-slate-800 px-1.5 py-0.5 text-[9px] text-slate-400">
                  <Lock className="h-2.5 w-2.5" /> Solo lectura
                </span>
              </span>
              {sourceBadge("ovaDownloadUrl")}
            </label>
            <div className="flex gap-2">
              <input
                value={ovaDownloadUrl}
                readOnly
                className="flex-1 rounded-xl border border-slate-800 bg-[#04070d] px-3 py-2 font-mono text-slate-300 cursor-default select-all focus:outline-none"
              />
              <button
                type="button"
                onClick={() => copyReadOnly("ova", ovaDownloadUrl)}
                className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-ink-900 px-3 py-2 font-mono text-xs text-slate-200 hover:border-signal hover:text-signal transition shrink-0"
              >
                {copiedField === "ova" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedField === "ova" ? "Copiado" : "Copiar"}
              </button>
            </div>
          </div>

          <div className="md:col-span-3 space-y-1.5">
            <label className="flex items-center justify-between font-mono text-slate-400">
              <span>CLIENTE DE CONSOLA EXTERNA (PuTTY / VNC / Terminal)</span>
              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] text-slate-400">
                LOCAL PREF
              </span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={
                  externalConsoleCmd === ""
                    ? ""
                    : externalConsoleCmd === "putty.exe -telnet {host} {port}"
                    ? "putty.exe -telnet {host} {port}"
                    : externalConsoleCmd === "wt.exe telnet {host} {port}"
                    ? "wt.exe telnet {host} {port}"
                    : "custom"
                }
                onChange={(e) => {
                  const v = e.target.value;
                  if (v === "custom") {
                    setExternalConsoleCmd(externalConsoleCmd || "putty.exe -telnet {host} {port}");
                  } else {
                    setExternalConsoleCmd(v);
                    saveExternalConsoleTemplate(v);
                  }
                }}
                className="rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 font-mono text-white focus:border-signal focus:outline-none"
              >
                <option value="">Automático (PuTTY / telnet:// del sistema)</option>
                <option value="putty.exe -telnet {host} {port}">PuTTY CLI (-telnet)</option>
                <option value="wt.exe telnet {host} {port}">Windows Terminal (telnet)</option>
                <option value="custom">Comando personalizado...</option>
              </select>
              <input
                value={externalConsoleCmd}
                onChange={(e) => {
                  setExternalConsoleCmd(e.target.value);
                  saveExternalConsoleTemplate(e.target.value);
                }}
                placeholder="Vacío = auto (PuTTY / telnet://{host}:{port})"
                className="sm:col-span-2 rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 font-mono text-white focus:border-signal focus:outline-none"
              />
            </div>
          </div>
        </div>

        {gns3Test && (
          <div
            className={`rounded-xl border p-3 text-xs font-mono ${
              gns3Test.online
                ? "border-emerald-500/30 bg-emerald-950/20 text-emerald-300"
                : "border-rose-500/30 bg-rose-950/20 text-rose-300"
            }`}
          >
            {gns3Test.online
              ? `✓ Conexión exitosa: GNS3 v${gns3Test.version} · ${gns3Test.templatesCount} plantillas detectadas.`
              : `✗ Error conectando a ${gns3Test.testedHost || gns3Host}: ${gns3Test.error}`}
          </div>
        )}

        {tplResults.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs font-mono">
            {tplResults.map((t) => (
              <div
                key={t.name}
                className="rounded-xl border border-slate-800 bg-[#05080f] p-3 space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">{t.name}</span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      t.action === "error"
                        ? "bg-rose-500/20 text-rose-300"
                        : "bg-emerald-500/20 text-emerald-300"
                    }`}
                  >
                    {t.action.toUpperCase()}
                  </span>
                </div>
                <div className="text-[10px] text-slate-400 truncate">{t.diskImage}</div>
                <div className="text-[10px] text-slate-500">{t.detail}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. AI Brain & Gemini Key */}
      <div className="noc-panel rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Bot className="h-4 w-4 text-signal" />
            2. Variables del Tutor IA (Ollama &amp; Gemini)
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1.5">
            <label className="flex items-center justify-between font-mono text-slate-400">
              <span>AI_PROVIDER</span>
              {sourceBadge("aiProvider")}
            </label>
            <select
              value={aiProvider}
              onChange={(e) => setAiProvider(e.target.value as any)}
              className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 text-white"
            >
              <option value="auto">Auto (Ollama → Gemini → Offline)</option>
              <option value="ollama">Ollama Local</option>
              <option value="gemini">Google Gemini API</option>
              <option value="local">Offline Heurístico</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="flex items-center justify-between font-mono text-slate-400">
              <span>OLLAMA_BASE_URL</span>
              {sourceBadge("ollamaBaseUrl")}
            </label>
            <div className="flex gap-2">
              <input
                value={ollamaBaseUrl}
                onChange={(e) => setOllamaBaseUrl(e.target.value)}
                className="flex-1 rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 font-mono text-white"
              />
              <button
                type="button"
                onClick={handleDetectOllama}
                disabled={detectingOllama}
                className="rounded-xl border border-slate-700 bg-ink-900 px-3 py-2 font-semibold text-slate-200 hover:border-signal hover:text-signal shrink-0"
              >
                {detectingOllama ? "..." : "Detectar"}
              </button>
            </div>
            {ollamaOnline !== null && (
              <span className={`text-[10px] font-mono ${ollamaOnline ? "text-emerald-400" : "text-amber-400"}`}>
                {ollamaOnline ? `Online (${ollamaModels.length} modelos)` : "Ollama no accesible"}
              </span>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="flex items-center justify-between font-mono text-slate-400">
              <span>OLLAMA_MODEL</span>
              {sourceBadge("ollamaModel")}
            </label>
            {ollamaModels.length > 0 ? (
              <select
                value={ollamaModel}
                onChange={(e) => setOllamaModel(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 font-mono text-white"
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
                value={ollamaModel}
                onChange={(e) => setOllamaModel(e.target.value)}
                placeholder="Ej: llama3.1:8b"
                className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 font-mono text-white"
              />
            )}
          </div>

          <div className="space-y-1.5">
            <label className="flex items-center justify-between font-mono text-slate-400">
              <span>GEMINI_MODEL</span>
              {sourceBadge("geminiModel")}
            </label>
            <div className="flex gap-2">
              <select
                value={geminiModel}
                onChange={(e) => setGeminiModel(e.target.value)}
                className="flex-1 rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 font-mono text-white"
              >
                {Array.from(new Set([...(geminiModel ? [geminiModel] : []), ...geminiModels])).map(
                  (m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  )
                )}
              </select>
              <button
                type="button"
                onClick={handleDetectGemini}
                disabled={detectingGemini}
                className="rounded-xl border border-slate-700 bg-ink-900 px-3 py-2 font-semibold text-slate-200 hover:border-signal hover:text-signal shrink-0"
              >
                {detectingGemini ? "..." : "Detectar"}
              </button>
            </div>
            <span
              className={`block text-[10px] font-mono ${
                geminiOnline ? "text-emerald-400" : geminiError ? "text-amber-400" : "text-slate-500"
              }`}
            >
              {geminiOnline && geminiModelsSource === "api"
                ? `Gemini API conectada (${geminiModels.length} modelos)`
                : geminiError || "Catálogo base (ingresa tu API Key para consultar Gemini API)"}
            </span>
          </div>

          <div className="md:col-span-2 space-y-1.5">
            <label className="flex items-center justify-between font-mono text-slate-400">
              <span>GEMINI_API_KEY</span>
              {sourceBadge("geminiApiKey")}
            </label>
            <input
              type="password"
              value={geminiApiKey}
              onChange={(e) => setGeminiApiKey(e.target.value)}
              onBlur={() => {
                if (geminiApiKey.trim()) handleDetectGemini();
              }}
              placeholder={hasGeminiKey ? "•••••••• (configurada — escribe solo para cambiar)" : "AIza..."}
              className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 font-mono text-white focus:border-signal focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* 3. Updates Section (GitHub Releases) */}
      <div id="updates" className="noc-panel rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <ArrowUpCircle className="h-4 w-4 text-signal" />
            3. Actualizaciones de la Plataforma (GitHub Releases)
          </h2>
          <button
            onClick={handleCheckUpdates}
            disabled={checkingUpdates}
            className="flex items-center gap-1.5 rounded-lg border border-signal/40 bg-signal/10 px-3 py-1.5 text-xs font-bold text-signal hover:bg-signal/20 transition"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${checkingUpdates ? "animate-spin" : ""}`} />
            {checkingUpdates ? "Buscando..." : "Buscar Actualizaciones"}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="md:col-span-1 space-y-1.5">
            <label className="flex items-center justify-between font-mono text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                GITHUB_REPO
                <span className="inline-flex items-center gap-1 rounded bg-slate-800 px-1.5 py-0.5 text-[9px] text-slate-400">
                  <Lock className="h-2.5 w-2.5" /> Solo lectura
                </span>
              </span>
              {sourceBadge("githubRepo")}
            </label>
            <div className="flex gap-2">
              <input
                value={githubRepo}
                readOnly
                className="flex-1 min-w-0 rounded-xl border border-slate-800 bg-[#04070d] px-3 py-2 font-mono text-slate-300 cursor-default select-all focus:outline-none"
              />
              <button
                type="button"
                onClick={() => copyReadOnly("repo", githubRepo)}
                className="flex items-center gap-1 rounded-xl border border-slate-700 bg-ink-900 px-2.5 py-2 font-mono text-xs text-slate-200 hover:border-signal hover:text-signal transition shrink-0"
                title="Copiar repositorio"
              >
                {copiedField === "repo" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#05080f] p-3.5 flex flex-col justify-center">
            <div className="text-[11px] font-mono text-slate-400">Versión Instalada</div>
            <div className="text-lg font-extrabold font-mono text-white">
              v{updateInfo?.currentVersion || "1.0.0"}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#05080f] p-3.5 flex flex-col justify-center">
            <div className="text-[11px] font-mono text-slate-400">Última en GitHub</div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-extrabold font-mono text-signal">
                v{updateInfo?.latestVersion || updateInfo?.currentVersion || "1.0.0"}
              </span>
              {updateInfo?.updateAvailable ? (
                <span className="rounded-full bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                  ¡Actualización disponible!
                </span>
              ) : (
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                  Al día
                </span>
              )}
            </div>
          </div>
        </div>

        {desktopUpdateState && (
          <div className="rounded-xl border border-signal/30 bg-signal/10 px-3.5 py-2 text-xs font-mono text-signal">
            Desktop Updater: {desktopUpdateState}
          </div>
        )}

        {updateInfo?.releaseNotes && (
          <div className="rounded-xl border border-slate-800 bg-[#05080f] p-4 space-y-2">
            <div className="font-mono text-[11px] font-bold text-slate-300">
              Notas de la versión ({updateInfo.releaseName || `v${updateInfo.latestVersion}`})
            </div>
            <article className="prose max-w-none text-xs">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{updateInfo.releaseNotes}</ReactMarkdown>
            </article>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          {updateInfo?.updateAvailable && typeof window !== "undefined" && window.networkstudioDesktop && (
            <button
              onClick={handleDesktopInstallUpdate}
              className="flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-2 text-xs font-bold text-ink-950 hover:bg-emerald-300 transition"
            >
              <Download className="h-4 w-4" />
              Descargar e Instalar Actualización (1 Clic)
            </button>
          )}

          {updateInfo?.downloadUrl && (
            <a
              href={updateInfo.downloadUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 rounded-xl border border-signal/40 bg-signal/15 px-4 py-2 text-xs font-bold text-signal hover:bg-signal/25 transition"
            >
              <Download className="h-3.5 w-3.5" />
              Descargar Instalador (.exe)
              {updateInfo.downloadSizeMb ? ` · ${updateInfo.downloadSizeMb} MB` : ""}
            </a>
          )}

          <a
            href={updateInfo?.releaseUrl || `https://github.com/${githubRepo}/releases`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#05080f] px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white transition"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Ver Releases en GitHub
          </a>
        </div>
      </div>

      {/* 4. Data & .env portability */}
      <div className="noc-panel rounded-2xl p-6 space-y-4">
        <div className="border-b border-slate-800 pb-3">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Database className="h-4 w-4 text-signal" />
            4. Base de Datos SQLite y Exportación `.env`
          </h2>
        </div>

        <div className="text-xs font-mono text-slate-400 space-y-1">
          <div>
            Ruta SQLite activa: <span className="text-slate-200">{dbPath}</span>
          </div>
          {!isPackaged && (
            <label className="inline-flex items-center gap-2 pt-2 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={syncEnvFile}
                onChange={(e) => setSyncEnvFile(e.target.checked)}
                className="rounded border-slate-700 bg-ink-900 text-signal"
              />
              <span>Al pulsar &quot;Guardar Todo&quot;, sincronizar también hacia archivo `.env.local`</span>
            </label>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <a
            href="/api/settings?download=db"
            className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#05080f] px-4 py-2 text-xs font-semibold text-slate-200 hover:border-signal hover:text-signal transition"
          >
            <Download className="h-3.5 w-3.5" />
            Descargar Backup SQLite (.db)
          </a>

          <a
            href="/api/settings?download=env"
            className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#05080f] px-4 py-2 text-xs font-semibold text-slate-200 hover:border-signal hover:text-signal transition"
          >
            <Download className="h-3.5 w-3.5" />
            Exportar Plantilla .env
          </a>

          <button
            onClick={handleResetEnv}
            className="flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 transition"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restablecer Overrides SQLite a .env Base
          </button>
        </div>
      </div>
    </div>
  );
}

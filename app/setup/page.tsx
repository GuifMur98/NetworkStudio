"use client";

import React, { useEffect, useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  XCircle,
  Server,
  Bot,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  Wrench,
  Rocket,
  Database,
  Download,
  FolderOpen,
  HardDrive,
  Pause,
  Play,
  X,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Copy,
  Check,
  Lock,
} from "lucide-react";
import type { NetworkStudioDesktopBridge, OvaProgressPayload } from "@/lib/desktop-bridge";

declare global {
  interface Window {
    networkstudioDesktop?: NetworkStudioDesktopBridge;
  }
}

interface TemplateRow {
  name: string;
  action: "ok" | "repaired" | "created" | "error";
  imagePresent: boolean;
  diskImage: string;
  detail?: string;
}

export default function SetupWizardPage() {
  const router = useRouter();
  const formId = useId();
  const [step, setStep] = useState(1);

  // System info
  const [dbPath, setDbPath] = useState("");
  const [isPackaged, setIsPackaged] = useState(false);

  // GNS3 config
  const [gns3Host, setGns3Host] = useState("http://localhost:80");
  const [gns3User, setGns3User] = useState("admin");
  const [gns3Pass, setGns3Pass] = useState("");
  const [hasGns3Pass, setHasGns3Pass] = useState(false);
  const [testingGns3, setTestingGns3] = useState(false);
  const [gns3TestResult, setGns3TestResult] = useState<{
    online: boolean;
    version?: string;
    templatesCount?: number;
    error?: string;
  } | null>(null);

  // GNS3 Templates check
  const [checkingTpls, setCheckingTpls] = useState(false);
  const [tplResults, setTplResults] = useState<TemplateRow[]>([]);

  // OVA Downloader state
  const [showOvaPanel, setShowOvaPanel] = useState(false);
  const [ovaSourceMode, setOvaSourceMode] = useState<"cloud" | "local">("cloud");
  const [ovaUrl, setOvaUrl] = useState("");
  const [ovaTargetDir, setOvaTargetDir] = useState("");
  const [ovaFreeGb, setOvaFreeGb] = useState<number>(0);
  const [ovaLowSpace, setOvaLowSpace] = useState(false);
  const [ovaMinGb, setOvaMinGb] = useState(45);
  const [localOvas, setLocalOvas] = useState<
    { name: string; sizeBytes: number; sizeGb: number }[]
  >([]);
  const [localStreamUrl, setLocalStreamUrl] = useState<string | null>(null);
  const [ovaJob, setOvaJob] = useState<OvaProgressPayload>({
    status: "idle",
    downloadedBytes: 0,
    totalBytes: 0,
    percent: 0,
    speedMbps: 0,
  });
  const [ovaTransport, setOvaTransport] = useState<"none" | "backend" | "desktop">("none");
  const [ovaWebFallbackUrl, setOvaWebFallbackUrl] = useState<string | null>(null);
  const [ovaError, setOvaError] = useState<string | null>(null);
  const [hasDesktopBridge, setHasDesktopBridge] = useState(false);

  // AI config
  const [aiProvider, setAiProvider] = useState<"auto" | "ollama" | "gemini" | "local">("auto");
  const [ollamaBaseUrl, setOllamaBaseUrl] = useState("http://localhost:11434");
  const [ollamaModel, setOllamaModel] = useState("");
  const [ollamaModels, setOllamaModels] = useState<string[]>([]);
  const [ollamaOnline, setOllamaOnline] = useState(false);
  const [detectingOllama, setDetectingOllama] = useState(false);
  const [geminiModel, setGeminiModel] = useState("gemini-2.5-flash");
  const [geminiModels, setGeminiModels] = useState<string[]>([
    "gemini-2.5-flash",
    "gemini-2.5-pro",
    "gemini-2.0-flash",
  ]);
  const [geminiOnline, setGeminiOnline] = useState(false);
  const [geminiError, setGeminiError] = useState<string | null>(null);
  const [detectingGemini, setDetectingGemini] = useState(false);
  const [geminiApiKey, setGeminiApiKey] = useState("");
  const [hasGeminiKey, setHasGeminiKey] = useState(false);
  const [copiedOvaUrl, setCopiedOvaUrl] = useState(false);

  // Final save & live curriculum totals
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [catalogTotals, setCatalogTotals] = useState<{
    lessons: number;
    labs: number;
    manuals: number;
    examQuestions: number;
  } | null>(null);

  const refreshOvaInfo = async (dir?: string) => {
    try {
      const qs = dir ? `&targetDir=${encodeURIComponent(dir)}` : "";
      const res = await fetch(`/api/ova?action=info${qs}`);
      const d = await res.json();
      if (d.ovaDownloadUrl) setOvaUrl((prev) => prev || d.ovaDownloadUrl);
      if (d.targetDir) setOvaTargetDir(d.targetDir);
      if (typeof d.freeGb === "number") setOvaFreeGb(d.freeGb);
      setOvaLowSpace(!!d.lowSpaceWarning);
      if (typeof d.minRecommendedFreeGb === "number") setOvaMinGb(d.minRecommendedFreeGb);
      setLocalOvas(Array.isArray(d.localOvas) ? d.localOvas : []);
      setLocalStreamUrl(d.localStreamUrl || null);
      if (d.job && d.job.status && d.job.status !== "idle") {
        setOvaJob(d.job);
        if (d.job.status === "downloading") setOvaTransport("backend");
      }
    } catch {}
  };

  const applyDiscovery = (d: any) => {
    if (typeof d.ollamaOnline === "boolean") {
      setOllamaOnline(!!d.ollamaOnline);
      const list: string[] = Array.isArray(d.ollamaModels) ? d.ollamaModels : [];
      setOllamaModels(list);
      if (d.ollamaOnline && list.length > 0) {
        setOllamaModel((prev) => prev || list[0]);
      }
    }
    if (Array.isArray(d.geminiModels)) {
      const gList: string[] = d.geminiModels.length > 0 ? d.geminiModels : ["gemini-2.5-flash"];
      setGeminiModels(gList);
      setGeminiOnline(!!d.geminiOnline);
      setGeminiError(d.geminiError || null);
      setGeminiModel((prev) => (prev && gList.includes(prev) ? prev : gList[0] || prev));
    }
  };

  useEffect(() => {
    setHasDesktopBridge(!!window.networkstudioDesktop?.isDesktop);
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => {
        if (d.gns3Host) setGns3Host(d.gns3Host);
        if (d.gns3User) setGns3User(d.gns3User);
        setHasGns3Pass(!!d.hasGns3Pass);
        if (d.ovaDownloadUrl) setOvaUrl(d.ovaDownloadUrl);
        if (d.aiProvider) setAiProvider(d.aiProvider);
        if (d.ollamaBaseUrl) setOllamaBaseUrl(d.ollamaBaseUrl);
        if (d.ollamaModel) setOllamaModel(d.ollamaModel);
        if (d.geminiModel) setGeminiModel(d.geminiModel);
        setHasGeminiKey(!!d.hasGeminiKey);
        if (d.dbPath) setDbPath(d.dbPath);
        setIsPackaged(!!d.isPackaged);
      })
      .catch(() => {});

    fetch("/api/progress")
      .then((r) => r.json())
      .then((d) => {
        if (d?.overall) {
          setCatalogTotals({
            lessons: d.overall.totalLessons || 0,
            labs: d.overall.totalLabs || 0,
            manuals: d.overall.totalManuals || 0,
            examQuestions: d.overall.totalExamQuestions || 0,
          });
        }
      })
      .catch(() => {});

    fetch("/api/assistant/config?discover=all")
      .then((r) => r.json())
      .then((d) => applyDiscovery(d))
      .catch(() => {});

    refreshOvaInfo();

    const unsubOva = window.networkstudioDesktop?.onOvaProgress?.((payload) => {
      setOvaTransport("desktop");
      setOvaJob({
        status: payload.status,
        filename: payload.filename,
        savedPath: payload.savedPath,
        downloadedBytes: payload.downloadedBytes || 0,
        totalBytes: payload.totalBytes || 0,
        percent: payload.percent || 0,
        speedMbps: payload.speedMbps || 0,
        error: payload.error || null,
        canResume: payload.canResume,
      });
      if (payload.error) setOvaError(payload.error);
    });

    return () => {
      if (typeof unsubOva === "function") unsubOva();
    };
  }, []);

  useEffect(() => {
    if (ovaTransport !== "backend") return;
    if (ovaJob.status !== "downloading" && ovaJob.status !== "paused") return;
    const timer = setInterval(async () => {
      try {
        const res = await fetch("/api/ova?action=progress");
        const d = await res.json();
        if (d.job) {
          setOvaJob({
            status: d.job.status,
            filename: d.job.filename,
            savedPath: d.job.finalPath || d.job.partPath,
            downloadedBytes: d.job.downloadedBytes || 0,
            totalBytes: d.job.totalBytes || 0,
            percent: d.job.percent || 0,
            speedMbps: d.job.speedMbps || 0,
            etaSeconds: d.job.etaSeconds,
            error: d.job.error || null,
          });
          if (d.job.error) setOvaError(d.job.error);
        }
      } catch {}
    }, 650);
    return () => clearInterval(timer);
  }, [ovaTransport, ovaJob.status]);

  const formatBytes = (bytes: number) => {
    if (!bytes || bytes <= 0) return "0 MB";
    if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
    return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  };

  const handlePickOvaFolder = async () => {
    if (!window.networkstudioDesktop?.pickFolder) return;
    const res = await window.networkstudioDesktop.pickFolder(ovaTargetDir);
    if (!res.canceled && res.path) {
      setOvaTargetDir(res.path);
      await refreshOvaInfo(res.path);
    }
  };

  const handleStartOvaDownload = async () => {
    setOvaError(null);
    setOvaWebFallbackUrl(null);
    const chosenUrl =
      ovaSourceMode === "local" && localStreamUrl ? localStreamUrl : ovaUrl.trim();
    if (!chosenUrl) {
      setOvaError("Ingresa una URL válida para descargar la imagen GNS3 VM (.ova).");
      return;
    }

    try {
      const res = await fetch("/api/ova", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: ovaJob.status === "paused" && ovaTransport === "backend" ? "resume_download" : "start_download",
          url: chosenUrl,
          targetDir: ovaTargetDir,
          filename: ovaSourceMode === "local" && localOvas[0]?.name ? localOvas[0].name : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setOvaError(data.error || "No se pudo iniciar la descarga.");
        return;
      }

      if (data.requiresInteractiveBrowser) {
        if (window.networkstudioDesktop?.startOvaBrowserDownload) {
          setOvaTransport("desktop");
          const desktopRes = await window.networkstudioDesktop.startOvaBrowserDownload({
            url: data.url || chosenUrl,
            targetDir: ovaTargetDir,
          });
          if (!desktopRes.started) {
            setOvaError(desktopRes.error || "No se pudo abrir la ventana de descarga.");
          }
        } else {
          setOvaWebFallbackUrl(data.url || chosenUrl);
        }
        return;
      }

      if (data.job) {
        setOvaTransport("backend");
        setOvaJob({
          status: data.job.status,
          filename: data.job.filename,
          savedPath: data.job.finalPath || data.job.partPath,
          downloadedBytes: data.job.downloadedBytes || 0,
          totalBytes: data.job.totalBytes || 0,
          percent: data.job.percent || 0,
          speedMbps: data.job.speedMbps || 0,
          error: data.job.error || null,
        });
      }
    } catch (e: any) {
      setOvaError(e.message || "Error de red al iniciar descarga.");
    }
  };

  const handlePauseOva = async () => {
    if (ovaTransport === "desktop") {
      await window.networkstudioDesktop?.pauseOvaDownload?.();
    } else {
      const res = await fetch("/api/ova", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "pause_download" }),
      });
      const d = await res.json();
      if (d.job) setOvaJob((prev) => ({ ...prev, ...d.job, status: d.job.status }));
    }
  };

  const handleResumeOva = async () => {
    if (ovaTransport === "desktop") {
      await window.networkstudioDesktop?.resumeOvaDownload?.();
    } else {
      await handleStartOvaDownload();
    }
  };

  const handleCancelOva = async () => {
    if (ovaTransport === "desktop") {
      await window.networkstudioDesktop?.cancelOvaDownload?.();
    } else {
      const res = await fetch("/api/ova", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel_download" }),
      });
      const d = await res.json();
      if (d.job) setOvaJob((prev) => ({ ...prev, ...d.job, status: d.job.status }));
    }
  };

  const handleTestGns3 = async () => {
    setTestingGns3(true);
    setGns3TestResult(null);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test_gns3",
          gns3Host,
          gns3User,
          gns3Pass,
        }),
      });
      const data = await res.json();
      setGns3TestResult(data);
    } catch (e: any) {
      setGns3TestResult({ online: false, error: e.message });
    } finally {
      setTestingGns3(false);
    }
  };

  const handleProvisionTemplates = async () => {
    setCheckingTpls(true);
    try {
      const res = await fetch("/api/gns3/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gns3Host,
          gns3User,
          gns3Pass,
          applyRepairs: true,
        }),
      });
      const data = await res.json();
      if (data.online) {
        setGns3TestResult({
          online: true,
          version: data.version,
          templatesCount: data.results?.length,
        });
      }
      setTplResults(data.results || []);
    } finally {
      setCheckingTpls(false);
    }
  };

  const handleDetectAi = async (target: "all" | "ollama" | "gemini" = "all") => {
    if (target !== "gemini") setDetectingOllama(true);
    if (target !== "ollama") {
      setDetectingGemini(true);
      setGeminiError(null);
    }
    try {
      const res = await fetch("/api/assistant/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "discover",
          target,
          ollamaBaseUrl,
          geminiApiKey: geminiApiKey.trim() || undefined,
        }),
      });
      const data = await res.json();
      applyDiscovery(data);
    } finally {
      if (target !== "gemini") setDetectingOllama(false);
      if (target !== "ollama") setDetectingGemini(false);
    }
  };

  const handleFinish = async () => {
    setSaving(true);
    setErrorMsg(null);
    try {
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
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "Error al guardar");
      window.dispatchEvent(new Event("ns:settings-updated"));
      router.push("/");
      router.refresh();
    } catch (e: any) {
      setErrorMsg(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-6">
      {/* Header */}
      <div className="noc-panel rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-signal/30 bg-signal/10 px-3 py-1 font-mono text-[11px] font-semibold text-signal">
              <Rocket className="h-3.5 w-3.5" />
              ASISTENTE DE INSTALACIÓN INICIAL
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-2">
              Configura NetworkStudio en 4 Pasos
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Conecta tu servidor GNS3, verifica las plantillas de laboratorio y elige el cerebro de IA sin tocar archivos de configuración manualmente.
            </p>
          </div>
          <Link
            href="/settings"
            className="text-xs font-mono text-slate-400 hover:text-signal transition"
          >
            Ir a Configuración Avanzada →
          </Link>
        </div>

        {/* Stepper */}
        <div className="grid grid-cols-4 gap-2 pt-2">
          {[
            { id: 1, title: "1. Entorno" },
            { id: 2, title: "2. Servidor GNS3" },
            { id: 3, title: "3. Cerebro IA" },
            { id: 4, title: "4. Finalizar" },
          ].map((s) => (
            <button
              key={s.id}
              onClick={() => setStep(s.id)}
              className={`rounded-xl border px-3 py-2 text-left text-xs font-mono transition ${
                step === s.id
                  ? "border-signal bg-signal/15 text-signal font-bold"
                  : step > s.id
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : "border-slate-800 bg-[#05080f] text-slate-500"
              }`}
            >
              {s.title}
            </button>
          ))}
        </div>
      </div>

      {/* Step 1: Welcome & System Diagnostics */}
      {step === 1 && (
        <div className="noc-panel rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <Database className="h-5 w-5 text-signal" />
            Paso 1 · Diagnóstico Local del Sistema
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Todo tu progreso, configuraciones y credenciales se guardan localmente en SQLite. Puedes editar cualquier parámetro más adelante desde <strong className="text-white">Configuración (/settings)</strong>.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
            <div className="rounded-xl border border-slate-800 bg-[#05080f] p-4 space-y-1">
              <div className="text-slate-400">Modo de Ejecución</div>
              <div className="font-bold text-white">
                {isPackaged ? "Aplicación Desktop (.exe)" : "Servidor Web Next.js Local"}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#05080f] p-4 space-y-1">
              <div className="text-slate-400">Base de Datos SQLite</div>
              <div className="font-bold text-signal truncate" title={dbPath}>
                {dbPath || "data/networkstudio.db"}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#05080f] p-4 space-y-1">
              <div className="text-slate-400">Currículo Cargado</div>
              <div className="font-bold text-emerald-300">
                {catalogTotals
                  ? `${catalogTotals.lessons} Lecciones · ${catalogTotals.labs} Labs GNS3 · ${catalogTotals.manuals} Manuales`
                  : "Consultando catálogo..."}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#05080f] p-4 space-y-1">
              <div className="text-slate-400">Bancos de Examen</div>
              <div className="font-bold text-white">
                {catalogTotals
                  ? `${catalogTotals.examQuestions} Preguntas Calibradas`
                  : "Consultando bancos..."}
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={() => setStep(2)}
              className="flex items-center gap-2 rounded-xl bg-signal px-5 py-2.5 text-xs font-bold text-ink-950 hover:bg-signal-dim shadow-glow transition"
            >
              Continuar a GNS3 <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: GNS3 & Templates */}
      {step === 2 && (
        <div className="noc-panel rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <Server className="h-5 w-5 text-signal" />
            Paso 2 · Conexión al Servidor GNS3 y Plantillas QEMU
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="sm:col-span-3 space-y-1.5">
              <label htmlFor={`${formId}-gns3-host`} className="font-mono text-slate-400">
                URL / IP del Servidor GNS3
              </label>
              <input
                id={`${formId}-gns3-host`}
                value={gns3Host}
                onChange={(e) => setGns3Host(e.target.value)}
                placeholder="http://192.168.1.100:80"
                className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3.5 py-2.5 font-mono text-white focus:border-signal focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor={`${formId}-gns3-user`} className="font-mono text-slate-400">
                Usuario GNS3
              </label>
              <input
                id={`${formId}-gns3-user`}
                value={gns3User}
                onChange={(e) => setGns3User(e.target.value)}
                placeholder="admin"
                className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3.5 py-2.5 font-mono text-white focus:border-signal focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor={`${formId}-gns3-pass`} className="font-mono text-slate-400">
                Contraseña GNS3 {hasGns3Pass ? "(ya guardada — escribe solo para reemplazar)" : ""}
              </label>
              <input
                id={`${formId}-gns3-pass`}
                type="password"
                value={gns3Pass}
                onChange={(e) => setGns3Pass(e.target.value)}
                placeholder={hasGns3Pass ? "•••••••• (dejar vacío para mantener)" : "Contraseña"}
                className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3.5 py-2.5 font-mono text-white focus:border-signal focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleTestGns3}
              disabled={testingGns3}
              className="flex items-center gap-2 rounded-xl border border-signal/40 bg-signal/15 px-4 py-2 text-xs font-bold text-signal hover:bg-signal/25 transition"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${testingGns3 ? "animate-spin" : ""}`} />
              {testingGns3 ? "Probando..." : "1. Probar Conexión"}
            </button>

            <button
              onClick={handleProvisionTemplates}
              disabled={checkingTpls}
              className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20 transition"
            >
              <Wrench className={`h-3.5 w-3.5 ${checkingTpls ? "animate-spin" : ""}`} />
              {checkingTpls ? "Verificando..." : "2. Verificar / Reparar 5 Plantillas QEMU"}
            </button>
          </div>

          {gns3TestResult && (
            <div
              className={`rounded-xl border p-3.5 text-xs font-mono flex items-center gap-2.5 ${
                gns3TestResult.online
                  ? "border-emerald-500/40 bg-emerald-950/20 text-emerald-300"
                  : "border-rose-500/40 bg-rose-950/20 text-rose-300"
              }`}
            >
              {gns3TestResult.online ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <XCircle className="h-4 w-4 shrink-0" />
              )}
              <span>
                {gns3TestResult.online
                  ? `Conectado a GNS3 v${gns3TestResult.version} (${gns3TestResult.templatesCount ?? 0} plantillas detectadas)`
                  : `Error de conexión: ${gns3TestResult.error}`}
              </span>
            </div>
          )}

          {tplResults.length > 0 && (
            <div className="rounded-xl border border-slate-800 bg-[#05080f] p-3 space-y-2 text-xs font-mono">
              {tplResults.map((t) => (
                <div key={t.name} className="flex items-center justify-between gap-2 py-1 border-b border-slate-800/60 last:border-0">
                  <div>
                    <span className="font-bold text-white">{t.name}</span>{" "}
                    <span className="text-[10px] text-slate-400">({t.diskImage})</span>
                  </div>
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                      t.action === "error"
                        ? "bg-rose-500/20 text-rose-300"
                        : t.imagePresent
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-amber-500/20 text-amber-300"
                    }`}
                  >
                    {t.action.toUpperCase()} {!t.imagePresent ? "· falta imagen" : ""}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* OVA Provisioning Panel */}
          <div className="rounded-2xl border border-indigo-500/30 bg-[#060b16] overflow-hidden">
            <button
              type="button"
              onClick={() => {
                setShowOvaPanel((v) => !v);
                refreshOvaInfo(ovaTargetDir);
              }}
              className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-indigo-950/30 transition"
            >
              <div className="flex items-center gap-2.5 text-xs">
                <Download className="h-4 w-4 text-indigo-400 shrink-0" />
                <div>
                  <span className="font-bold text-white">
                    ¿No tienes la GNS3 VM ni las imágenes? Descargar GNS3 VM (.ova)
                  </span>
                  <span className="block text-[11px] text-slate-400">
                    Incluye la VM preconfigurada (~42 GB) con IOSv, IOSvL2, ASAv e IOU listas para importar.
                  </span>
                </div>
              </div>
              {showOvaPanel ? (
                <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
              )}
            </button>

            {showOvaPanel && (
              <div className="border-t border-indigo-500/20 p-4 space-y-4 text-xs">
                {localOvas.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setOvaSourceMode("cloud")}
                      className={`rounded-xl border px-3 py-1.5 font-mono text-[11px] font-semibold transition ${
                        ovaSourceMode === "cloud"
                          ? "border-signal/60 bg-signal/15 text-signal"
                          : "border-slate-700 bg-[#05080f] text-slate-300"
                      }`}
                    >
                      OneDrive / URL Oficial
                    </button>
                    <button
                      type="button"
                      onClick={() => setOvaSourceMode("local")}
                      className={`rounded-xl border px-3 py-1.5 font-mono text-[11px] font-semibold transition ${
                        ovaSourceMode === "local"
                          ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-300"
                          : "border-slate-700 bg-[#05080f] text-slate-300"
                      }`}
                    >
                      Servidor LAN ({localOvas[0].name} · {localOvas[0].sizeGb} GB)
                    </button>
                  </div>
                )}

                {ovaSourceMode === "cloud" ? (
                  <div className="space-y-1.5">
                    <label htmlFor={`${formId}-ova-url`} className="flex items-center justify-between font-mono text-slate-400">
                      <span>URL Oficial de Descarga OVA (OneDrive)</span>
                      <span className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-400">
                        <Lock className="h-2.5 w-2.5" /> Solo lectura
                      </span>
                    </label>
                    <div className="flex gap-2">
                      <input
                        id={`${formId}-ova-url`}
                        value={ovaUrl}
                        readOnly
                        className="flex-1 rounded-xl border border-slate-800 bg-[#04070d] px-3 py-2 font-mono text-[11px] text-slate-300 cursor-default select-all focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(ovaUrl);
                          setCopiedOvaUrl(true);
                          setTimeout(() => setCopiedOvaUrl(false), 1800);
                        }}
                        className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-ink-900 px-3 py-2 font-mono text-[11px] text-slate-200 hover:border-signal hover:text-signal transition shrink-0"
                      >
                        {copiedOvaUrl ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedOvaUrl ? "Copiado" : "Copiar"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3 font-mono text-[11px] text-emerald-300">
                    Fuente LAN detectada en este servidor: <strong>{localOvas[0]?.name}</strong> ({localOvas[0]?.sizeGb} GB) vía HTTP Range streaming.
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label htmlFor={`${formId}-ova-dir`} className="font-mono text-slate-400">
                      Carpeta de Destino (.ova)
                    </label>
                    <span
                      className={`inline-flex items-center gap-1 font-mono text-[11px] ${
                        ovaLowSpace ? "text-amber-300" : "text-emerald-300"
                      }`}
                    >
                      <HardDrive className="h-3.5 w-3.5" />
                      Espacio libre: {ovaFreeGb} GB
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      id={`${formId}-ova-dir`}
                      value={ovaTargetDir}
                      onChange={(e) => setOvaTargetDir(e.target.value)}
                      onBlur={() => refreshOvaInfo(ovaTargetDir)}
                      className="flex-1 rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 font-mono text-[11px] text-white focus:border-signal focus:outline-none"
                    />
                    {hasDesktopBridge && (
                      <button
                        type="button"
                        onClick={handlePickOvaFolder}
                        className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 font-mono text-[11px] text-slate-200 hover:border-signal transition"
                      >
                        <FolderOpen className="h-3.5 w-3.5 text-signal" /> Elegir Carpeta
                      </button>
                    )}
                  </div>
                </div>

                {ovaLowSpace && (
                  <div className="rounded-xl border border-amber-500/40 bg-amber-950/25 p-3 flex items-start gap-2 text-[11px] text-amber-200">
                    <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      Espacio libre bajo ({ovaFreeGb} GB). Para descargar e importar la GNS3 VM completa se recomiendan al menos <strong>{ovaMinGb} GB libres</strong>. Cambia la carpeta destino a otro disco si es necesario.
                    </span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleStartOvaDownload}
                    disabled={ovaJob.status === "downloading"}
                    className="flex items-center gap-2 rounded-xl bg-indigo-500 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-400 disabled:opacity-50 transition"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {ovaJob.status === "downloading"
                      ? "Descargando OVA..."
                      : "Descargar GNS3 VM (.ova)"}
                  </button>

                  {ovaJob.status === "downloading" && (
                    <button
                      type="button"
                      onClick={handlePauseOva}
                      className="flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/20"
                    >
                      <Pause className="h-3.5 w-3.5" /> Pausar
                    </button>
                  )}

                  {ovaJob.status === "paused" && (
                    <button
                      type="button"
                      onClick={handleResumeOva}
                      className="flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                    >
                      <Play className="h-3.5 w-3.5" /> Reanudar
                    </button>
                  )}

                  {(ovaJob.status === "downloading" || ovaJob.status === "paused") && (
                    <button
                      type="button"
                      onClick={handleCancelOva}
                      className="flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                    >
                      <X className="h-3.5 w-3.5" /> Cancelar
                    </button>
                  )}
                </div>

                {ovaWebFallbackUrl && (
                  <div className="rounded-xl border border-signal/40 bg-signal/10 p-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-200">
                    <span>
                      Estás en navegador web: OneDrive abrirá la descarga directa en una nueva pestaña. Guarda el archivo en <code className="text-signal">{ovaTargetDir}</code>.
                    </span>
                    <a
                      href={ovaWebFallbackUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-signal px-3 py-1.5 font-bold text-ink-950 hover:bg-signal-dim"
                    >
                      Abrir Descarga OneDrive <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                )}

                {ovaError && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-950/20 p-3 font-mono text-[11px] text-rose-300">
                    ✗ {ovaError}
                  </div>
                )}

                {ovaJob.status !== "idle" && (
                  <div className="rounded-xl border border-slate-800 bg-[#05080f] p-3.5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                      <span className="font-bold text-white">
                        {ovaJob.filename || "GNS3 VM.ova"} ·{" "}
                        <span className="text-signal uppercase">{ovaJob.status}</span>
                      </span>
                      <span className="text-slate-300">
                        {formatBytes(ovaJob.downloadedBytes)}
                        {ovaJob.totalBytes > 0 ? ` / ${formatBytes(ovaJob.totalBytes)}` : ""} (
                        {ovaJob.percent}%) {ovaJob.speedMbps > 0 ? `· ${ovaJob.speedMbps} Mbps` : ""}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full w-full origin-left transition-transform duration-200 ease-[var(--ease-out)] ${
                          ovaJob.status === "completed"
                            ? "bg-emerald-400"
                            : ovaJob.status === "error"
                              ? "bg-rose-400"
                              : "bg-indigo-400"
                        }`}
                        style={{ transform: `scaleX(${Math.min(1, Math.max(0, ovaJob.percent / 100))})` }}
                      />
                    </div>
                    {ovaJob.savedPath && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-400 font-mono">
                        <span className="truncate">{ovaJob.savedPath}</span>
                        {ovaJob.status === "completed" && hasDesktopBridge && (
                          <button
                            type="button"
                            onClick={() =>
                              window.networkstudioDesktop?.showItemInFolder?.(ovaJob.savedPath!)
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-emerald-300 hover:bg-emerald-500/25"
                          >
                            <FolderOpen className="h-3 w-3" /> Abrir Carpeta
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="rounded-xl border border-slate-800/80 bg-[#05080f]/80 p-3 space-y-1 text-[11px] text-slate-300">
                  <div className="font-bold text-white">Guía rápida tras descargar la .ova:</div>
                  <ol className="list-decimal list-inside space-y-0.5 text-slate-400">
                    <li>Abre VMware Workstation Player/Pro o VirtualBox e importa el archivo <code className="text-slate-200">.ova</code>.</li>
                    <li>Verifica que la virtualización anidada (VT-x/AMD-V) esté activa y conecta en modo Bridged o Host-Only.</li>
                    <li>Enciende la GNS3 VM y anota la IP que muestra en pantalla (ej. <code className="text-slate-200">192.168.x.x</code>).</li>
                    <li>Pega esa IP arriba en <strong>URL / IP del Servidor GNS3</strong> y haz clic en <strong>1. Probar Conexión</strong>.</li>
                  </ol>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              onClick={() => setStep(1)}
              className="flex items-center gap-1.5 rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" /> Atrás
            </button>
            <button
              onClick={() => setStep(3)}
              className="flex items-center gap-2 rounded-xl bg-signal px-5 py-2.5 text-xs font-bold text-ink-950 hover:bg-signal-dim shadow-glow transition"
            >
              Continuar a IA <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: AI Brain */}
      {step === 3 && (
        <div className="noc-panel rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <Bot className="h-5 w-5 text-signal" />
            Paso 3 · Cerebro del Asistente Tutor IA (Opcional)
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <label htmlFor={`${formId}-ai-provider`} className="font-mono text-slate-400">
                Proveedor IA
              </label>
              <select
                id={`${formId}-ai-provider`}
                value={aiProvider}
                onChange={(e) => setAiProvider(e.target.value as any)}
                className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2.5 text-white focus:border-signal focus:outline-none"
              >
                <option value="auto">Auto (Ollama Local → Gemini → Offline)</option>
                <option value="ollama">Ollama Local (Privado / Sin API Key)</option>
                <option value="gemini">Google Gemini API</option>
                <option value="local">Solo Heurístico Offline (Sin LLM)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor={`${formId}-gemini-model`} className="font-mono text-slate-400">
                  Modelo Google Gemini
                </label>
                <span className="font-mono text-[10px] text-slate-400">
                  {geminiOnline ? `API (${geminiModels.length})` : "Catálogo base"}
                </span>
              </div>
              <div className="flex gap-2">
                <select
                  id={`${formId}-gemini-model`}
                  value={geminiModel}
                  onChange={(e) => setGeminiModel(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2.5 font-mono text-white focus:border-signal focus:outline-none"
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
                  onClick={() => handleDetectAi("gemini")}
                  disabled={detectingGemini}
                  className="rounded-xl border border-slate-700 bg-ink-900 px-3 py-2 font-semibold text-slate-200 hover:border-signal hover:text-signal shrink-0"
                >
                  {detectingGemini ? "..." : "Detectar"}
                </button>
              </div>
              {geminiError && (
                <span className="text-[10px] font-mono text-amber-400">{geminiError}</span>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor={`${formId}-ollama-url`} className="font-mono text-slate-400">
                URL Ollama
              </label>
              <div className="flex gap-2">
                <input
                  id={`${formId}-ollama-url`}
                  value={ollamaBaseUrl}
                  onChange={(e) => setOllamaBaseUrl(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 font-mono text-white"
                />
                <button
                  type="button"
                  onClick={() => handleDetectAi("ollama")}
                  disabled={detectingOllama}
                  className="rounded-xl border border-slate-700 bg-ink-900 px-3 py-2 font-semibold text-slate-200 hover:border-signal hover:text-signal shrink-0"
                >
                  {detectingOllama ? "..." : "Detectar"}
                </button>
              </div>
              {ollamaOnline && (
                <span className="text-[10px] font-mono text-emerald-400">
                  ✓ Ollama detectado ({ollamaModels.length} modelos)
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor={`${formId}-ollama-model`} className="font-mono text-slate-400">
                Modelo Ollama
              </label>
              {ollamaModels.length > 0 ? (
                <select
                  id={`${formId}-ollama-model`}
                  value={ollamaModel}
                  onChange={(e) => setOllamaModel(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2.5 font-mono text-white"
                >
                  <option value="">(Primer modelo disponible)</option>
                  {Array.from(new Set([...(ollamaModel ? [ollamaModel] : []), ...ollamaModels])).map(
                    (m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    )
                  )}
                </select>
              ) : (
                <input
                  id={`${formId}-ollama-model`}
                  value={ollamaModel}
                  onChange={(e) => setOllamaModel(e.target.value)}
                  placeholder="Ej: llama3.1:8b"
                  className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2.5 font-mono text-white"
                />
              )}
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label htmlFor={`${formId}-gemini-key`} className="font-mono text-slate-400">
                Google Gemini API Key {hasGeminiKey ? "(ya guardada — escribe para reemplazar)" : "(Opcional)"}
              </label>
              <input
                id={`${formId}-gemini-key`}
                type="password"
                value={geminiApiKey}
                onChange={(e) => setGeminiApiKey(e.target.value)}
                onBlur={() => {
                  if (geminiApiKey.trim()) handleDetectAi("gemini");
                }}
                placeholder={hasGeminiKey ? "•••••••• (dejar vacío para mantener)" : "AIza..."}
                className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3.5 py-2.5 font-mono text-white focus:border-signal focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              onClick={() => setStep(2)}
              className="flex items-center gap-1.5 rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" /> Atrás
            </button>
            <button
              onClick={() => setStep(4)}
              className="flex items-center gap-2 rounded-xl bg-signal px-5 py-2.5 text-xs font-bold text-ink-950 hover:bg-signal-dim shadow-glow transition"
            >
              Revisar y Guardar <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Summary & Save */}
      {step === 4 && (
        <div className="noc-panel rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-signal" />
            Paso 4 · Todo Listo para Despegar
          </h2>

          <div className="rounded-xl border border-slate-800 bg-[#05080f] p-4 space-y-2 text-xs font-mono">
            <div className="flex justify-between">
              <span className="text-slate-400">Servidor GNS3:</span>
              <span className="text-white font-bold">{gns3Host}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Usuario GNS3:</span>
              <span className="text-white">{gns3User}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Cerebro Tutor IA:</span>
              <span className="text-signal uppercase">{aiProvider}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Persistencia:</span>
              <span className="text-emerald-300">{dbPath || "SQLite local"}</span>
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/20 p-3 text-xs text-rose-300">
              {errorMsg}
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              onClick={() => setStep(3)}
              className="flex items-center gap-1.5 rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" /> Atrás
            </button>
            <button
              onClick={handleFinish}
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-emerald-400 px-6 py-2.5 text-xs font-bold text-ink-950 hover:bg-emerald-300 shadow-glow transition disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              {saving ? "Guardando..." : "Guardar Configuración y Entrar"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

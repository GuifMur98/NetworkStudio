"use client";

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import pkg from "@/package.json";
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
  Cpu,
  Terminal,
  Power,
  Eye,
  EyeOff,
  LayoutGrid,
  Sparkles,
  ShieldCheck,
  FolderOpen,
  Search,
  Trash2,
} from "lucide-react";
import { Badge, Button, Modal, Panel } from "@/components/ui";
import { notifyToast } from "@/lib/toast";
import { copyToClipboard } from "@/lib/clipboard";
import type {
  DesktopProcessSnapshot,
  DesktopServerLogEntry,
  NetworkStudioDesktopBridge,
} from "@/lib/desktop-bridge";
import {
  getSavedExternalConsoleTemplate,
  saveExternalConsoleTemplate,
} from "@/lib/external-console";

declare global {
  interface Window {
    networkstudioDesktop?: NetworkStudioDesktopBridge;
  }
}

type SettingsTab = "gns3" | "ia" | "updates" | "datos" | "procesos" | "all";

const TAB_ITEMS: Array<{
  id: Exclude<SettingsTab, "all">;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "gns3", label: "GNS3 y Consola", shortLabel: "GNS3", icon: Server },
  { id: "ia", label: "Tutor IA", shortLabel: "IA", icon: Bot },
  { id: "updates", label: "Actualizaciones", shortLabel: "Updates", icon: ArrowUpCircle },
  { id: "datos", label: "Base de Datos y .env", shortLabel: "Datos", icon: Database },
  { id: "procesos", label: "Identidad y Procesos", shortLabel: "Procesos", icon: Cpu },
];

function resolveTabFromHash(hash: string): SettingsTab | null {
  const clean = hash.replace(/^#/, "").trim().toLowerCase();
  if (clean === "gns3" || clean === "ia" || clean === "updates" || clean === "datos" || clean === "procesos") {
    return clean;
  }
  return null;
}

function formatUptime(seconds: number): string {
  if (!seconds || seconds < 0) return "0s";
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hrs > 0) return `${hrs}h ${mins}m ${secs}s`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

export default function SettingsPage() {
  const formId = useId();
  const [activeTab, setActiveTab] = useState<SettingsTab>("gns3");
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  // Settings form
  const [gns3Host, setGns3Host] = useState("http://localhost:80");
  const [gns3User, setGns3User] = useState("admin");
  const [gns3Pass, setGns3Pass] = useState("");
  const [showGns3Pass, setShowGns3Pass] = useState(false);
  const [hasGns3Pass, setHasGns3Pass] = useState(false);
  const [ovaDownloadUrl, setOvaDownloadUrl] = useState("");
  const [aiProvider, setAiProvider] = useState<"auto" | "ollama" | "gemini" | "local">("auto");
  const [ollamaBaseUrl, setOllamaBaseUrl] = useState("http://localhost:11434");
  const [ollamaModel, setOllamaModel] = useState("");
  const [geminiModel, setGeminiModel] = useState("gemini-2.5-flash");
  const [geminiApiKey, setGeminiApiKey] = useState("");
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [hasGeminiKey, setHasGeminiKey] = useState(false);
  const [githubRepo, setGithubRepo] = useState("GuifMur98/NetworkStudio");
  const [externalConsoleCmd, setExternalConsoleCmd] = useState("");
  const [syncEnvFile, setSyncEnvFile] = useState(false);
  const [initialSnapshot, setInitialSnapshot] = useState<string>("");

  // Meta
  const [dbPath, setDbPath] = useState("");
  const [isPackaged, setIsPackaged] = useState(false);
  const [setupCompleted, setSetupCompleted] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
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

  // Processes & Integrated Monitor
  const [processInfo, setProcessInfo] = useState<any>(null);
  const [desktopProcesses, setDesktopProcesses] = useState<DesktopProcessSnapshot | null>(null);
  const [serverLogs, setServerLogs] = useState<DesktopServerLogEntry[]>([]);
  const [refreshingProcesses, setRefreshingProcesses] = useState(false);
  const [autoRefreshProcesses, setAutoRefreshProcesses] = useState(true);
  const [autoScrollLogs, setAutoScrollLogs] = useState(true);
  const [logStreamFilter, setLogStreamFilter] = useState<"all" | "stdout" | "stderr" | "system">("all");
  const [logQuery, setLogQuery] = useState("");
  const logsContainerRef = useRef<HTMLDivElement>(null);

  const currentSnapshot = useMemo(
    () =>
      JSON.stringify({
        gns3Host,
        gns3User,
        gns3Pass,
        aiProvider,
        ollamaBaseUrl,
        ollamaModel,
        geminiModel,
        geminiApiKey,
        externalConsoleCmd,
      }),
    [
      gns3Host,
      gns3User,
      gns3Pass,
      aiProvider,
      ollamaBaseUrl,
      ollamaModel,
      geminiModel,
      geminiApiKey,
      externalConsoleCmd,
    ]
  );

  const isDirty = !loading && initialSnapshot !== "" && currentSnapshot !== initialSnapshot;

  const selectTab = (tab: SettingsTab) => {
    setActiveTab(tab);
    if (typeof window !== "undefined" && tab !== "all") {
      window.history.replaceState(null, "", `#${tab}`);
    }
  };

  const copyReadOnly = async (field: "ova" | "repo", val: string) => {
    const ok = await copyToClipboard(val);
    if (!ok) {
      notifyToast("No se pudo copiar al portapapeles", "error", 2200);
      return;
    }
    setCopiedField(field);
    notifyToast("Copiado al portapapeles", "info", 1800);
    setTimeout(() => setCopiedField((prev) => (prev === field ? null : prev)), 2000);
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
      const savedCmd = getSavedExternalConsoleTemplate();
      setExternalConsoleCmd(savedCmd);
      const [sRes, uRes, aiRes, gRes] = await Promise.all([
        fetch("/api/settings", { cache: "no-store" }),
        fetch("/api/updates", { cache: "no-store" }),
        fetch("/api/assistant/config?discover=all", { cache: "no-store" }),
        fetch("/api/gns3/status", { cache: "no-store" }).catch(() => null),
      ]);
      const s = await sRes.json();
      const loadedHost = s.gns3Host || "http://localhost:80";
      const loadedUser = s.gns3User || "admin";
      const loadedProv = s.aiProvider || "auto";
      const loadedOllamaUrl = s.ollamaBaseUrl || "http://localhost:11434";
      const loadedOllamaModel = s.ollamaModel || "";
      const loadedGeminiModel = s.geminiModel || "gemini-2.5-flash";

      setGns3Host(loadedHost);
      setGns3User(loadedUser);
      setGns3Pass("");
      setHasGns3Pass(!!s.hasGns3Pass);
      setOvaDownloadUrl(s.ovaDownloadUrl || "");
      setAiProvider(loadedProv);
      setOllamaBaseUrl(loadedOllamaUrl);
      setOllamaModel(loadedOllamaModel);
      setGeminiModel(loadedGeminiModel);
      setGeminiApiKey("");
      setHasGeminiKey(!!s.hasGeminiKey);
      setGithubRepo(s.githubRepo || "GuifMur98/NetworkStudio");
      setDbPath(s.dbPath || "");
      setIsPackaged(!!s.isPackaged);
      setSetupCompleted(!!s.setupCompleted);
      setNeedsSetup(!!s.needsSetup);
      setSources(s.sources || {});
      setUpdateInfo(await uRes.json());
      if (gRes && gRes.ok) {
        const gData = await gRes.json();
        setGns3Test((prev: any) => prev || gData);
      }

      let resolvedOllamaModel = loadedOllamaModel;
      let resolvedGeminiModel = loadedGeminiModel;
      if (aiRes.ok) {
        const aiData = await aiRes.json();
        applyAiDiscovery(aiData);
        if (!resolvedOllamaModel && aiData.ollamaOnline && Array.isArray(aiData.ollamaModels) && aiData.ollamaModels[0]) {
          resolvedOllamaModel = aiData.ollamaModels[0];
        }
        if (Array.isArray(aiData.geminiModels) && aiData.geminiModels.length > 0 && !aiData.geminiModels.includes(resolvedGeminiModel)) {
          resolvedGeminiModel = aiData.geminiModels[0];
        }
      }

      setInitialSnapshot(
        JSON.stringify({
          gns3Host: loadedHost,
          gns3User: loadedUser,
          gns3Pass: "",
          aiProvider: loadedProv,
          ollamaBaseUrl: loadedOllamaUrl,
          ollamaModel: resolvedOllamaModel,
          geminiModel: resolvedGeminiModel,
          geminiApiKey: "",
          externalConsoleCmd: savedCmd,
        })
      );
    } catch {} finally {
      setLoading(false);
    }
  };

  const loadProcesses = useCallback(async (quiet = false) => {
    if (!quiet) setRefreshingProcesses(true);
    try {
      const [pRes, dSnap] = await Promise.all([
        fetch("/api/processes", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
        window.networkstudioDesktop?.getProcesses?.().catch(() => null) ?? Promise.resolve(null),
      ]);
      if (pRes) setProcessInfo(pRes);
      if (dSnap) {
        setDesktopProcesses(dSnap);
        if (Array.isArray(dSnap.recentLogs)) setServerLogs(dSnap.recentLogs);
      }
    } finally {
      if (!quiet) setRefreshingProcesses(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const initialTab = resolveTabFromHash(window.location.hash);
      if (initialTab) setActiveTab(initialTab);
      const onHashChange = () => {
        const nextTab = resolveTabFromHash(window.location.hash);
        if (nextTab) setActiveTab(nextTab);
      };
      window.addEventListener("hashchange", onHashChange);
      return () => window.removeEventListener("hashchange", onHashChange);
    }
  }, []);

  useEffect(() => {
    loadConfig();
    loadProcesses(false);
    const unsub = window.networkstudioDesktop?.onUpdateStatus?.((st: any) => {
      setDesktopUpdateState(st?.message || JSON.stringify(st));
    });
    const unsubLogs = window.networkstudioDesktop?.onServerLog?.((entry: DesktopServerLogEntry) => {
      setServerLogs((prev) => [...prev.slice(-299), entry]);
    });
    return () => {
      if (typeof unsub === "function") unsub();
      if (typeof unsubLogs === "function") unsubLogs();
    };
  }, [loadProcesses]);

  useEffect(() => {
    if (!autoRefreshProcesses) return;
    if (activeTab !== "procesos" && activeTab !== "all") return;
    const timer = setInterval(() => {
      loadProcesses(true);
    }, 3000);
    return () => clearInterval(timer);
  }, [autoRefreshProcesses, activeTab, loadProcesses]);

  useEffect(() => {
    if (autoScrollLogs && logsContainerRef.current) {
      logsContainerRef.current.scrollTop = logsContainerRef.current.scrollHeight;
    }
  }, [serverLogs, autoScrollLogs]);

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
        setSetupCompleted(!!data.config.setupCompleted);
        setNeedsSetup(!!data.config.needsSetup);
        setSources(data.config.sources || {});
      }
      setInitialSnapshot(
        JSON.stringify({
          gns3Host,
          gns3User,
          gns3Pass: "",
          aiProvider,
          ollamaBaseUrl,
          ollamaModel,
          geminiModel,
          geminiApiKey: "",
          externalConsoleCmd,
        })
      );
      window.dispatchEvent(new Event("ns:settings-updated"));
      const msg = data.syncedEnvPath
        ? `Configuración aplicada en SQLite y sincronizada a ${data.syncedEnvPath}.`
        : "Configuración guardada y aplicada en caliente en SQLite.";
      setSaveMsg(msg);
      notifyToast("Configuración guardada", "success");
    } catch (e: any) {
      setErrorMsg(e.message);
      notifyToast(e.message || "Error al guardar", "error");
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
      const result = await res.json();
      setGns3Test(result);
      notifyToast(
        result.online ? `GNS3 v${result.version} conectado` : "No se pudo conectar a GNS3",
        result.online ? "success" : "warning"
      );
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
        notifyToast("Plantillas verificadas en GNS3", "success");
      } else {
        notifyToast("No fue posible verificar plantillas", "warning");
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
    setResetting(true);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_env" }),
      });
      if (res.ok) {
        setResetConfirmOpen(false);
        await loadConfig();
        window.dispatchEvent(new Event("ns:settings-updated"));
        setSaveMsg("Configuración restablecida a los valores base de .env / predeterminados.");
        notifyToast("Overrides SQLite restablecidos", "info");
      }
    } finally {
      setResetting(false);
    }
  };

  const handleCheckUpdates = async () => {
    setCheckingUpdates(true);
    try {
      const res = await fetch("/api/updates?force=1", { cache: "no-store" });
      const info = await res.json();
      setUpdateInfo(info);
      if (window.networkstudioDesktop?.checkForUpdates) {
        const desktopRes = await window.networkstudioDesktop.checkForUpdates();
        if (desktopRes?.message) setDesktopUpdateState(desktopRes.message);
      }
      notifyToast(
        info?.updateAvailable
          ? `Nueva versión v${info.latestVersion} disponible`
          : "Plataforma actualizada",
        info?.updateAvailable ? "info" : "success"
      );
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

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const nextIdx =
      e.key === "ArrowRight"
        ? (idx + 1) % TAB_ITEMS.length
        : (idx - 1 + TAB_ITEMS.length) % TAB_ITEMS.length;
    const nextTab = TAB_ITEMS[nextIdx].id;
    selectTab(nextTab);
    tabRefs.current[nextTab]?.focus();
  };

  const filteredServerLogs = useMemo(() => {
    const q = logQuery.trim().toLowerCase();
    return serverLogs.filter((entry) => {
      if (logStreamFilter !== "all" && entry.stream !== logStreamFilter) return false;
      if (q && !entry.line.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [serverLogs, logStreamFilter, logQuery]);

  const totalChromiumRamMb = useMemo(() => {
    if (!desktopProcesses?.appMetrics) return 0;
    return Number(
      desktopProcesses.appMetrics.reduce((acc, m) => acc + (m.memoryMB || 0), 0).toFixed(1)
    );
  }, [desktopProcesses]);

  const serverData = desktopProcesses?.serverProcess || processInfo?.serverProcess;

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

  const showSection = (tab: Exclude<SettingsTab, "all">) => activeTab === "all" || activeTab === tab;
  const cleanGns3Host = gns3Host.replace(/^https?:\/\//, "").replace(/\/+$/, "");
  const isDesktopMode = typeof window !== "undefined" && !!window.networkstudioDesktop?.isDesktop;

  return (
    <div className="mx-auto max-w-6xl min-w-0 overflow-x-hidden px-4 py-7 sm:px-6 lg:px-8 space-y-5 pb-24">
      {/* Header NOC */}
      <Panel variant="hero" className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          <img
            src="/brand/networkstudio-icon.svg"
            alt="NetworkStudio"
            className="h-12 w-12 rounded-2xl border border-signal/35 shadow-glow shrink-0"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="signal">
                <Settings className="h-3 w-3" />
                CONFIGURACIÓN & ACTUALIZACIONES
              </Badge>
              <Badge tone={needsSetup && !gns3Test?.online ? "warning" : "success"}>
                {needsSetup && !gns3Test?.online ? "Pendiente de configurar" : "Entorno configurado"}
              </Badge>
              <Badge tone="neutral">v{updateInfo?.currentVersion || pkg.version}</Badge>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-2">
              Centro de Control, Entorno y Versiones
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Administra GNS3, tutor IA, releases de GitHub, SQLite y monitor de procesos desde un solo lugar.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            href="/setup"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/90 bg-[#05080f] px-4 py-2 text-xs font-semibold text-slate-200 hover:border-signal hover:text-signal transition"
          >
            <Rocket className="h-3.5 w-3.5" />
            Re-ejecutar Wizard
          </Link>

          <Button
            variant="primary"
            size="md"
            loading={saving}
            disabled={loading}
            onClick={handleSave}
            className="relative"
          >
            <Save className="h-4 w-4" />
            {saving ? "Guardando..." : "Guardar Cambios"}
            {isDirty && (
              <span
                className="h-2 w-2 rounded-full bg-ink-950 animate-pulse"
                title="Cambios sin guardar"
              />
            )}
          </Button>
        </div>
      </Panel>

      {/* Diagnostic Status Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => selectTab("gns3")}
          className={`text-left rounded-2xl border p-4 transition ${
            activeTab === "gns3"
              ? "border-signal/50 bg-[#0d172a]"
              : "border-slate-800/90 bg-[#0a101d] hover:border-slate-700"
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
            <span className="flex items-center gap-1.5">
              <Server className="h-3.5 w-3.5 text-signal" />
              Servidor GNS3
            </span>
            <Badge tone={gns3Test?.online ? "success" : setupCompleted ? "info" : "warning"}>
              {gns3Test?.online ? `v${gns3Test.version}` : setupCompleted ? "Guardado" : "Offline"}
            </Badge>
          </div>
          <div className="mt-2 font-mono text-xs font-bold text-white truncate">{cleanGns3Host}</div>
          <div className="mt-0.5 font-mono text-[10px] text-slate-400 truncate">
            Usuario: {gns3User} · {hasGns3Pass ? "Con contraseña" : "Sin contraseña"}
          </div>
        </button>

        <button
          type="button"
          onClick={() => selectTab("ia")}
          className={`text-left rounded-2xl border p-4 transition ${
            activeTab === "ia"
              ? "border-signal/50 bg-[#0d172a]"
              : "border-slate-800/90 bg-[#0a101d] hover:border-slate-700"
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
            <span className="flex items-center gap-1.5">
              <Bot className="h-3.5 w-3.5 text-signal" />
              Cerebro IA
            </span>
            <Badge tone={ollamaOnline || geminiOnline ? "success" : "neutral"}>
              {aiProvider.toUpperCase()}
            </Badge>
          </div>
          <div className="mt-2 font-mono text-xs font-bold text-white truncate">
            {aiProvider === "ollama"
              ? ollamaModel || "Ollama local"
              : aiProvider === "gemini"
                ? geminiModel
                : aiProvider === "local"
                  ? "Heurístico Offline"
                  : ollamaOnline
                    ? `Ollama (${ollamaModel || ollamaModels[0] || "OK"})`
                    : geminiOnline
                      ? geminiModel
                      : "Auto (Ollama → Gemini → Local)"}
          </div>
          <div className="mt-0.5 font-mono text-[10px] text-slate-400 truncate">
            {hasGeminiKey ? "Gemini Key activa" : "Sin Gemini Key"} · Ollama {ollamaOnline ? "Online" : "Offline"}
          </div>
        </button>

        <button
          type="button"
          onClick={() => selectTab("updates")}
          className={`text-left rounded-2xl border p-4 transition ${
            activeTab === "updates"
              ? "border-signal/50 bg-[#0d172a]"
              : "border-slate-800/90 bg-[#0a101d] hover:border-slate-700"
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
            <span className="flex items-center gap-1.5">
              <ArrowUpCircle className="h-3.5 w-3.5 text-signal" />
              Actualizaciones
            </span>
            <Badge tone={updateInfo?.updateAvailable ? "warning" : "success"}>
              {updateInfo?.updateAvailable ? `v${updateInfo.latestVersion}` : "Al día"}
            </Badge>
          </div>
          <div className="mt-2 font-mono text-xs font-bold text-white truncate">
            Instalada: v{updateInfo?.currentVersion || pkg.version}
          </div>
          <div className="mt-0.5 font-mono text-[10px] text-slate-400 truncate">
            GitHub: {githubRepo}
          </div>
        </button>

        <button
          type="button"
          onClick={() => selectTab("procesos")}
          className={`text-left rounded-2xl border p-4 transition ${
            activeTab === "procesos"
              ? "border-signal/50 bg-[#0d172a]"
              : "border-slate-800/90 bg-[#0a101d] hover:border-slate-700"
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-signal" />
              Procesos PC
            </span>
            <Badge tone="success">0 ocultos</Badge>
          </div>
          <div className="mt-2 font-mono text-xs font-bold text-white truncate">
            {serverData?.executable || serverData?.executableName || "NetworkStudio-Server"}
          </div>
          <div className="mt-0.5 font-mono text-[10px] text-slate-400 truncate">
            PID {serverData?.pid || "—"} · Puerto {serverData?.port || 3000}
          </div>
        </button>
      </div>

      {/* Segmented Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-800/90 bg-[#070b14] p-1.5">
        <div role="tablist" aria-label="Secciones de configuración" className="flex flex-wrap items-center gap-1">
          {TAB_ITEMS.map((tab, idx) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                role="tab"
                type="button"
                aria-selected={selected}
                onClick={() => selectTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  selected
                    ? "bg-[#101c2e] text-white border border-signal/40 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]"
                    : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 border border-transparent"
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${selected ? "text-signal" : ""}`} />
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.shortLabel}</span>
                {tab.id === "updates" && updateInfo?.updateAvailable && (
                  <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => selectTab(activeTab === "all" ? "gns3" : "all")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-mono transition border ${
            activeTab === "all"
              ? "border-signal/40 bg-signal/15 text-signal font-bold"
              : "border-slate-800 bg-[#05080f] text-slate-400 hover:text-white"
          }`}
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          {activeTab === "all" ? "Vista por pestañas" : "Ver todo"}
        </button>
      </div>

      {/* Inline Feedback Banners */}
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
      {showSection("gns3") && (
        <Panel id="gns3" className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Server className="h-4 w-4 text-signal" />
                Servidor GNS3, Consola Externa y Plantillas QEMU
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Define la URL API de tu GNS3 Server y valida que las 5 imágenes base estén listas.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" loading={testingGns3} onClick={handleTestGns3}>
                <RefreshCw className="h-3.5 w-3.5" />
                Probar Conexión
              </Button>
              <Button
                variant="outline"
                size="sm"
                loading={repairingTpls}
                onClick={handleRepairTemplates}
                className="border-emerald-500/40 text-emerald-300 hover:border-emerald-400 hover:text-emerald-200"
              >
                <Wrench className="h-3.5 w-3.5" />
                Verificar / Reparar 5 Plantillas
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="space-y-1.5">
              <label htmlFor={`${formId}-gns3-host`} className="flex items-center justify-between font-mono text-slate-300">
                <span>GNS3_HOST</span>
                {sourceBadge("gns3Host")}
              </label>
              <input
                id={`${formId}-gns3-host`}
                value={gns3Host}
                onChange={(e) => setGns3Host(e.target.value)}
                placeholder="http://192.168.56.10:3080"
                className="noc-input font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor={`${formId}-gns3-user`} className="flex items-center justify-between font-mono text-slate-300">
                <span>GNS3_USER</span>
                {sourceBadge("gns3User")}
              </label>
              <input
                id={`${formId}-gns3-user`}
                value={gns3User}
                onChange={(e) => setGns3User(e.target.value)}
                className="noc-input font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor={`${formId}-gns3-pass`} className="flex items-center justify-between font-mono text-slate-300">
                <span>GNS3_PASS</span>
                {sourceBadge("gns3Pass")}
              </label>
              <div className="relative">
                <input
                  id={`${formId}-gns3-pass`}
                  type={showGns3Pass ? "text" : "password"}
                  value={gns3Pass}
                  onChange={(e) => setGns3Pass(e.target.value)}
                  placeholder={hasGns3Pass ? "•••••••• (guardada)" : "Sin contraseña"}
                  className="noc-input pr-9 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowGns3Pass((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  aria-label={showGns3Pass ? "Ocultar contraseña" : "Mostrar contraseña"}
                >
                  {showGns3Pass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            <div className="md:col-span-3 space-y-1.5">
              <label htmlFor={`${formId}-ova-url`} className="flex items-center justify-between font-mono text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  OVA_DOWNLOAD_URL (GNS3 VM .ova)
                  <Badge tone="neutral">
                    <Lock className="h-2.5 w-2.5" /> Solo lectura
                  </Badge>
                </span>
                {sourceBadge("ovaDownloadUrl")}
              </label>
              <div className="flex gap-2">
                <input
                  id={`${formId}-ova-url`}
                  value={ovaDownloadUrl}
                  readOnly
                  className="noc-input flex-1 min-w-0 font-mono cursor-default select-all"
                />
                <Button variant="outline" size="sm" onClick={() => copyReadOnly("ova", ovaDownloadUrl)}>
                  {copiedField === "ova" ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedField === "ova" ? "Copiado" : "Copiar"}
                </Button>
              </div>
            </div>

            <div className="md:col-span-3 space-y-1.5">
              <label htmlFor={`${formId}-ext-console-preset`} className="flex items-center justify-between font-mono text-slate-300">
                <span>CLIENTE DE CONSOLA EXTERNA (PuTTY / VNC / Terminal)</span>
                <Badge tone="neutral">LOCAL PREF</Badge>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  id={`${formId}-ext-console-preset`}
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
                  className="noc-select font-mono"
                >
                  <option value="">Automático (PuTTY / telnet:// del sistema)</option>
                  <option value="putty.exe -telnet {host} {port}">PuTTY CLI (-telnet)</option>
                  <option value="wt.exe telnet {host} {port}">Windows Terminal (telnet)</option>
                  <option value="custom">Comando personalizado...</option>
                </select>
                <input
                  aria-label="Comando personalizado de consola externa"
                  value={externalConsoleCmd}
                  onChange={(e) => {
                    setExternalConsoleCmd(e.target.value);
                    saveExternalConsoleTemplate(e.target.value);
                  }}
                  placeholder="Vacío = auto (PuTTY / telnet://{host}:{port})"
                  className="noc-input sm:col-span-2 font-mono"
                />
              </div>
            </div>
          </div>

          {gns3Test && (
            <div
              className={`rounded-xl border p-3.5 text-xs font-mono ${
                gns3Test.online
                  ? "border-emerald-500/30 bg-emerald-950/20 text-emerald-300"
                  : "border-rose-500/30 bg-rose-950/20 text-rose-300"
              }`}
            >
              {gns3Test.online
                ? `✓ Conexión exitosa: GNS3 v${gns3Test.version}${gns3Test.templatesCount !== undefined ? ` · ${gns3Test.templatesCount} plantillas detectadas.` : "."}`
                : `✗ Error conectando a ${gns3Test.testedHost || gns3Host}: ${gns3Test.error || "Servidor inaccesible"}`}
            </div>
          )}

          {tplResults.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs font-mono">
              {tplResults.map((t) => (
                <div
                  key={t.name}
                  className="rounded-xl border border-slate-800 bg-[#05080f] p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-white truncate">{t.name}</span>
                    <Badge tone={t.action === "error" ? "danger" : "success"}>
                      {t.action.toUpperCase()}
                    </Badge>
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">{t.diskImage}</div>
                  <div className="text-[10px] text-slate-400">{t.detail}</div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      )}

      {/* 2. AI Brain & Gemini Key */}
      {showSection("ia") && (
        <Panel id="ia" className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Bot className="h-4 w-4 text-signal" />
                Variables del Tutor IA (Ollama &amp; Google Gemini)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Elige ejecución local sin costos con Ollama, modelos Gemini en la nube o motor heurístico offline.
              </p>
            </div>
            <Badge tone="signal">
              <Sparkles className="h-3 w-3" />
              Modo: {aiProvider.toUpperCase()}
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {(
              [
                { id: "auto", title: "Automático", desc: "Ollama → Gemini → Offline" },
                { id: "ollama", title: "Ollama Local", desc: "100% privado en tu PC" },
                { id: "gemini", title: "Google Gemini", desc: "API rápida en la nube" },
                { id: "local", title: "Offline Base", desc: "Sin red ni API Keys" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setAiProvider(opt.id)}
                className={`text-left rounded-xl border p-3 transition ${
                  aiProvider === opt.id
                    ? "border-signal bg-signal/10 text-white"
                    : "border-slate-800 bg-[#05080f] text-slate-300 hover:border-slate-700"
                }`}
              >
                <div className="font-display text-xs font-bold flex items-center justify-between">
                  <span>{opt.title}</span>
                  {aiProvider === opt.id && (
                    <span className="h-2 w-2 rounded-full bg-signal" />
                  )}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">{opt.desc}</div>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <label htmlFor={`${formId}-ai-provider`} className="flex items-center justify-between font-mono text-slate-300">
                <span>AI_PROVIDER</span>
                {sourceBadge("aiProvider")}
              </label>
              <select
                id={`${formId}-ai-provider`}
                value={aiProvider}
                onChange={(e) => setAiProvider(e.target.value as any)}
                className="noc-select"
              >
                <option value="auto">Auto (Ollama → Gemini → Offline)</option>
                <option value="ollama">Ollama Local</option>
                <option value="gemini">Google Gemini API</option>
                <option value="local">Offline Heurístico</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor={`${formId}-ollama-url`} className="flex items-center justify-between font-mono text-slate-300">
                <span>OLLAMA_BASE_URL</span>
                {sourceBadge("ollamaBaseUrl")}
              </label>
              <div className="flex gap-2">
                <input
                  id={`${formId}-ollama-url`}
                  value={ollamaBaseUrl}
                  onChange={(e) => setOllamaBaseUrl(e.target.value)}
                  className="noc-input flex-1 min-w-0 font-mono"
                />
                <Button variant="outline" size="sm" loading={detectingOllama} onClick={handleDetectOllama}>
                  Detectar
                </Button>
              </div>
              {ollamaOnline !== null && (
                <span className={`block text-[10px] font-mono ${ollamaOnline ? "text-emerald-400" : "text-amber-400"}`}>
                  {ollamaOnline ? `Online (${ollamaModels.length} modelos)` : "Ollama no accesible en este endpoint"}
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor={`${formId}-ollama-model`} className="flex items-center justify-between font-mono text-slate-300">
                <span>OLLAMA_MODEL</span>
                {sourceBadge("ollamaModel")}
              </label>
              {ollamaModels.length > 0 ? (
                <select
                  id={`${formId}-ollama-model`}
                  value={ollamaModel}
                  onChange={(e) => setOllamaModel(e.target.value)}
                  className="noc-select font-mono"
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
                  id={`${formId}-ollama-model`}
                  value={ollamaModel}
                  onChange={(e) => setOllamaModel(e.target.value)}
                  placeholder="Ej: llama3.1:8b"
                  className="noc-input font-mono"
                />
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor={`${formId}-gemini-model`} className="flex items-center justify-between font-mono text-slate-300">
                <span>GEMINI_MODEL</span>
                {sourceBadge("geminiModel")}
              </label>
              <div className="flex gap-2">
                <select
                  id={`${formId}-gemini-model`}
                  value={geminiModel}
                  onChange={(e) => setGeminiModel(e.target.value)}
                  className="noc-select flex-1 min-w-0 font-mono"
                >
                  {Array.from(new Set([...(geminiModel ? [geminiModel] : []), ...geminiModels])).map(
                    (m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    )
                  )}
                </select>
                <Button variant="outline" size="sm" loading={detectingGemini} onClick={handleDetectGemini}>
                  Detectar
                </Button>
              </div>
              <span
                className={`block text-[10px] font-mono ${
                  geminiOnline ? "text-emerald-400" : geminiError ? "text-amber-400" : "text-slate-400"
                }`}
              >
                {geminiOnline && geminiModelsSource === "api"
                  ? `Gemini API conectada (${geminiModels.length} modelos)`
                  : geminiError || "Catálogo base (ingresa tu API Key para consultar Gemini API)"}
              </span>
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label htmlFor={`${formId}-gemini-key`} className="flex items-center justify-between font-mono text-slate-300">
                <span>GEMINI_API_KEY</span>
                {sourceBadge("geminiApiKey")}
              </label>
              <div className="relative">
                <input
                  id={`${formId}-gemini-key`}
                  type={showGeminiKey ? "text" : "password"}
                  value={geminiApiKey}
                  onChange={(e) => setGeminiApiKey(e.target.value)}
                  onBlur={() => {
                    if (geminiApiKey.trim()) handleDetectGemini();
                  }}
                  placeholder={hasGeminiKey ? "•••••••• (configurada — escribe solo para cambiar)" : "AIza..."}
                  className="noc-input pr-9 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowGeminiKey((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  aria-label={showGeminiKey ? "Ocultar API Key" : "Mostrar API Key"}
                >
                  {showGeminiKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          </div>
        </Panel>
      )}

      {/* 3. Updates Section (GitHub Releases) */}
      {showSection("updates") && (
        <Panel id="updates" className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <ArrowUpCircle className="h-4 w-4 text-signal" />
                Actualizaciones de la Plataforma (GitHub Releases)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Comprueba nuevas versiones publicadas, lee notas de lanzamiento y actualiza en 1 clic desde Desktop.
              </p>
            </div>
            <Button variant="secondary" size="sm" loading={checkingUpdates} onClick={handleCheckUpdates}>
              <RefreshCw className="h-3.5 w-3.5" />
              {checkingUpdates ? "Buscando..." : "Buscar Actualizaciones"}
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="space-y-1.5">
              <label htmlFor={`${formId}-github-repo`} className="flex items-center justify-between font-mono text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  GITHUB_REPO
                  <Badge tone="neutral">
                    <Lock className="h-2.5 w-2.5" /> Solo lectura
                  </Badge>
                </span>
                {sourceBadge("githubRepo")}
              </label>
              <div className="flex gap-2">
                <input
                  id={`${formId}-github-repo`}
                  value={githubRepo}
                  readOnly
                  className="noc-input flex-1 min-w-0 font-mono cursor-default select-all"
                />
                <Button
                  variant="outline"
                  size="sm"
                  aria-label="Copiar repositorio GitHub"
                  onClick={() => copyReadOnly("repo", githubRepo)}
                >
                  {copiedField === "repo" ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </Button>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#05080f] p-4 flex flex-col justify-center">
              <div className="text-[11px] font-mono text-slate-400">Versión Instalada</div>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-xl font-extrabold font-mono text-white">
                  v{updateInfo?.currentVersion || pkg.version}
                </span>
                <Badge tone={isPackaged ? "info" : "neutral"}>
                  {isPackaged ? "Desktop App" : "Local / Web"}
                </Badge>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#05080f] p-4 flex flex-col justify-center">
              <div className="text-[11px] font-mono text-slate-400">Última en GitHub</div>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="text-xl font-extrabold font-mono text-signal">
                  v{updateInfo?.latestVersion || updateInfo?.currentVersion || pkg.version}
                </span>
                {updateInfo?.updateAvailable ? (
                  <Badge tone="warning">¡Actualización disponible!</Badge>
                ) : (
                  <Badge tone="success">Al día</Badge>
                )}
              </div>
            </div>
          </div>

          {desktopUpdateState && (
            <div className="rounded-xl border border-signal/30 bg-signal/10 px-4 py-2.5 text-xs font-mono text-signal">
              Desktop Updater: {desktopUpdateState}
            </div>
          )}

          {updateInfo?.releaseNotes && (
            <div className="rounded-xl border border-slate-800 bg-[#05080f] p-4 space-y-2">
              <div className="flex items-center justify-between font-mono text-[11px] font-bold text-slate-300">
                <span>Notas de la versión ({updateInfo.releaseName || `v${updateInfo.latestVersion}`})</span>
                {updateInfo?.publishedAt && (
                  <span className="text-slate-400">
                    {new Date(updateInfo.publishedAt).toLocaleDateString()}
                  </span>
                )}
              </div>
              <article className="prose max-w-none text-xs">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{updateInfo.releaseNotes}</ReactMarkdown>
              </article>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            {updateInfo?.updateAvailable && isDesktopMode && (
              <Button
                variant="primary"
                size="md"
                onClick={handleDesktopInstallUpdate}
                className="bg-emerald-400 hover:bg-emerald-300 text-ink-950"
              >
                <Download className="h-4 w-4" />
                Descargar e Instalar Actualización (1 Clic)
              </Button>
            )}

            {updateInfo?.downloadUrl && (
              <a
                href={updateInfo.downloadUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-signal/40 bg-signal/15 px-4 py-2 text-xs font-bold text-signal hover:bg-signal/25 transition"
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
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#05080f] px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white transition"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Ver Releases en GitHub
            </a>
          </div>
        </Panel>
      )}

      {/* 4. Data & .env portability */}
      {showSection("datos") && (
        <Panel id="datos" className="min-w-0 p-6 space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Database className="h-4 w-4 text-signal" />
              Base de Datos SQLite y Exportación `.env`
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Respalda tu progreso académico y configuración (sin exponer secretos en texto plano).
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-slate-800 bg-[#05080f] p-4 text-xs font-mono text-slate-300 space-y-2">
            <div className="min-w-0 break-words">
              <span className="text-slate-400">Ruta SQLite activa: </span>
              <span className="text-signal break-all">{dbPath || "Cargando..."}</span>
            </div>
            {!isPackaged && (
              <label className="inline-flex items-center gap-2 pt-1 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={syncEnvFile}
                  onChange={(e) => setSyncEnvFile(e.target.checked)}
                  className="rounded border-slate-700 bg-ink-900 text-signal"
                />
                <span>Al pulsar &quot;Guardar Cambios&quot;, sincronizar también hacia archivo `.env.local`</span>
              </label>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="/api/settings?download=db"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#05080f] px-4 py-2 text-xs font-semibold text-slate-200 hover:border-signal hover:text-signal transition"
            >
              <Download className="h-3.5 w-3.5" />
              Descargar Backup SQLite (.db)
            </a>

            <a
              href="/api/settings?download=env"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#05080f] px-4 py-2 text-xs font-semibold text-slate-200 hover:border-signal hover:text-signal transition"
            >
              <Download className="h-3.5 w-3.5" />
              Exportar Plantilla .env
            </a>

            <Button variant="danger" size="sm" onClick={() => setResetConfirmOpen(true)}>
              <RotateCcw className="h-3.5 w-3.5" />
              Restablecer Overrides SQLite a .env Base
            </Button>
          </div>
        </Panel>
      )}

      {/* 5. Identity & Integrated Live Processes Monitor */}
      {showSection("procesos") && (
        <Panel id="procesos" className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Cpu className="h-4 w-4 text-signal" />
                Identidad del Proyecto, Procesos y Consola en Vivo
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Monitor integrado en tiempo real: ejecutables, PIDs, consumo, puertos y logs del servidor sin procesos ocultos.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex items-center gap-2 text-xs font-mono text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoRefreshProcesses}
                  onChange={(e) => setAutoRefreshProcesses(e.target.checked)}
                  className="rounded border-slate-700 bg-[#05080f]"
                />
                Auto-refresco (3s)
              </label>
              <Button
                variant="secondary"
                size="sm"
                loading={refreshingProcesses}
                onClick={() => loadProcesses(false)}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Actualizar
              </Button>
              {isDesktopMode && serverData?.execPath && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.networkstudioDesktop?.showItemInFolder?.(serverData.execPath)}
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  Ubicar Ejecutable
                </Button>
              )}
              {isDesktopMode && window.networkstudioDesktop?.quitAllProcesses && (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => window.networkstudioDesktop?.quitAllProcesses?.()}
                >
                  <Power className="h-3.5 w-3.5" />
                  Detener Todo y Salir
                </Button>
              )}
            </div>
          </div>

          {/* Identity Showcase */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-center rounded-xl border border-slate-800 bg-[#05080f] p-4">
            <div className="lg:col-span-2 overflow-hidden rounded-xl border border-slate-800/90">
              <img
                src="/brand/networkstudio-identity.png"
                alt="NetworkStudio — Imagen identificativa"
                className="w-full h-auto object-cover"
              />
            </div>
            <div className="space-y-3 text-xs">
              <div className="flex items-center gap-3">
                <img
                  src="/brand/networkstudio-icon.png"
                  alt="Icono NetworkStudio"
                  className="h-14 w-14 rounded-2xl border border-signal/30 shadow-glow"
                />
                <div>
                  <div className="font-display text-base font-extrabold text-white">NetworkStudio</div>
                  <div className="font-mono text-[11px] text-signal">
                    ID: com.networkstudio.app · v{desktopProcesses?.version || processInfo?.version || pkg.version}
                  </div>
                </div>
              </div>
              <p className="text-slate-400 leading-relaxed">
                Ejecución transparente sin procesos ocultos. En Windows Desktop utiliza ejecutables dedicados
                (<code className="text-slate-200">NetworkStudio.exe</code> y{" "}
                <code className="text-slate-200">NetworkStudio-Server.exe</code>), icono en bandeja del sistema
                y cierre automático si la ventana principal termina.
              </p>
              <Badge tone="success">
                <CheckCircle2 className="h-3.5 w-3.5" />
                0 procesos ocultos · Visibilidad completa
              </Badge>
            </div>
          </div>

          {/* Integrated Monitor KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="rounded-xl border border-slate-800 bg-[#05080f] p-3.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                App Principal
              </div>
              <div className="font-mono text-base font-extrabold text-white mt-1 tabular-nums">
                {desktopProcesses?.mainProcess?.pid ? `PID ${desktopProcesses.mainProcess.pid}` : "Modo Web"}
              </div>
              <div className="font-mono text-[10px] text-signal truncate">
                {desktopProcesses?.mainProcess?.executable || "Navegador"}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#05080f] p-3.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Servidor Next.js
              </div>
              <div className="font-mono text-base font-extrabold text-white mt-1 tabular-nums">
                PID {serverData?.pid || "—"}
              </div>
              <div className="font-mono text-[10px] text-emerald-300 truncate">
                {serverData?.executable || serverData?.executableName || "NetworkStudio-Server"}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#05080f] p-3.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Puerto & Uptime
              </div>
              <div className="font-mono text-base font-extrabold text-signal mt-1 tabular-nums">
                :{serverData?.port || 3000}
              </div>
              <div className="font-mono text-[10px] text-slate-400">
                Activo {formatUptime(serverData?.uptimeSeconds || 0)}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#05080f] p-3.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Memoria Server / UI
              </div>
              <div className="font-mono text-base font-extrabold text-white mt-1 tabular-nums">
                {processInfo?.serverProcess?.memoryRssMb ?? "—"} MB
              </div>
              <div className="font-mono text-[10px] text-slate-400">
                {desktopProcesses
                  ? `UI Chromium: ${totalChromiumRamMb} MB`
                  : `Heap: ${processInfo?.serverProcess?.heapUsedMb ?? "—"} MB`}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#05080f] p-3.5 col-span-2 lg:col-span-1">
              <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Ventanas Activas
              </div>
              <div className="font-mono text-base font-extrabold text-white mt-1 tabular-nums">
                {desktopProcesses?.activeWindows?.length ?? 1}
              </div>
              <div className="font-mono text-[10px] text-slate-400">
                Auto-refresco {autoRefreshProcesses ? "ON (3s)" : "Pausado"}
              </div>
            </div>
          </div>

          {/* Active Processes Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#05080f]">
            <table className="w-full text-left text-xs font-mono">
              <thead className="border-b border-slate-800 bg-[#080d18] text-[11px] text-slate-400">
                <tr>
                  <th className="px-4 py-2.5">Proceso / Rol</th>
                  <th className="px-4 py-2.5">Ejecutable</th>
                  <th className="px-4 py-2.5">PID</th>
                  <th className="px-4 py-2.5">Puerto / Memoria</th>
                  <th className="px-4 py-2.5">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-slate-200">
                {desktopProcesses?.mainProcess && (
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-white">App Principal Desktop</td>
                    <td className="px-4 py-2.5 text-signal">{desktopProcesses.mainProcess.executable}</td>
                    <td className="px-4 py-2.5 tabular-nums">{desktopProcesses.mainProcess.pid}</td>
                    <td className="px-4 py-2.5">{desktopProcesses.localUrl}</td>
                    <td className="px-4 py-2.5">
                      <Badge tone="success">Visible (UI + Tray)</Badge>
                    </td>
                  </tr>
                )}
                {serverData && (
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-white">Servidor Web & API GNS3</td>
                    <td className="px-4 py-2.5 text-signal">
                      {serverData.executable || serverData.executableName}
                    </td>
                    <td className="px-4 py-2.5 tabular-nums">{serverData.pid}</td>
                    <td className="px-4 py-2.5 tabular-nums">
                      127.0.0.1:{serverData.port} · {processInfo?.serverProcess?.memoryRssMb ?? "—"} MB
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge tone={serverData.running === false ? "danger" : "success"}>
                        {serverData.running === false ? "Detenido" : "Activo (Watchdog)"}
                      </Badge>
                    </td>
                  </tr>
                )}
                {desktopProcesses?.appMetrics?.map((m) => (
                  <tr key={`${m.pid}-${m.type}`} className="text-slate-400">
                    <td className="px-4 py-2">Chromium ({m.type})</td>
                    <td className="px-4 py-2">NetworkStudio.exe</td>
                    <td className="px-4 py-2 tabular-nums">{m.pid}</td>
                    <td className="px-4 py-2 tabular-nums">
                      {m.memoryMB} MB · CPU {m.cpuPercent}%
                    </td>
                    <td className="px-4 py-2">
                      <Badge tone="neutral">Identificado</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Integrated Live Server Console */}
          <div className="rounded-xl border border-slate-800 bg-[#04070d] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-mono font-bold text-slate-200">
                <Terminal className="h-4 w-4 text-signal" />
                <span>Consola en Vivo de NetworkStudio-Server</span>
                <Badge tone="neutral">{filteredServerLogs.length}</Badge>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    value={logQuery}
                    onChange={(e) => setLogQuery(e.target.value)}
                    placeholder="Filtrar logs..."
                    aria-label="Filtrar logs del servidor"
                    className="noc-input noc-input-sm pl-8 pr-3 w-40 sm:w-48 font-mono"
                  />
                </div>

                <div className="inline-flex rounded-lg border border-slate-800 bg-[#070b14] p-0.5 text-[11px] font-mono">
                  {(["all", "stdout", "stderr", "system"] as const).map((kind) => (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => setLogStreamFilter(kind)}
                      className={`rounded-md px-2.5 py-1 capitalize transition ${
                        logStreamFilter === kind
                          ? "bg-signal/20 text-signal font-bold"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {kind === "all" ? "Todos" : kind}
                    </button>
                  ))}
                </div>

                <label className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoScrollLogs}
                    onChange={(e) => setAutoScrollLogs(e.target.checked)}
                    className="rounded border-slate-700 bg-[#05080f]"
                  />
                  Auto-scroll
                </label>

                <Button variant="ghost" size="xs" onClick={() => setServerLogs([])}>
                  <Trash2 className="h-3 w-3" />
                  Limpiar
                </Button>
              </div>
            </div>

            <div
              ref={logsContainerRef}
              className="noc-well h-56 overflow-y-auto p-3 font-mono text-[11px] space-y-1"
            >
              {filteredServerLogs.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center text-slate-400 gap-1">
                  <Server className="h-4 w-4 text-slate-500" />
                  <p>
                    {isDesktopMode
                      ? "Esperando eventos del servidor (NetworkStudio-Server.exe)..."
                      : "En modo navegador web, los logs de salida se muestran en la terminal visible del servidor Next.js."}
                  </p>
                </div>
              ) : (
                filteredServerLogs.map((entry, idx) => (
                  <div
                    key={`${entry.timestamp}-${idx}`}
                    className={`leading-relaxed break-all ${
                      entry.stream === "stderr"
                        ? "text-rose-300"
                        : entry.stream === "system"
                          ? "text-amber-300"
                          : "text-slate-300"
                    }`}
                  >
                    <span className="text-slate-500">[{entry.timestamp.slice(11, 19)}]</span>{" "}
                    <span className="text-slate-400 uppercase text-[10px]">[{entry.stream}]</span>{" "}
                    {entry.line}
                  </div>
                ))
              )}
            </div>
          </div>
        </Panel>
      )}

      {/* Sticky Unsaved Changes Bar */}
      {isDirty && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[min(92vw,720px)] rounded-2xl border border-signal/45 bg-[#091120]/95 px-5 py-3 shadow-2xl backdrop-blur-md flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-slate-200">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400 animate-pulse shrink-0" />
            <span>Tienes cambios pendientes de guardar en la configuración.</span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="xs" onClick={loadConfig}>
              Descartar
            </Button>
            <Button variant="primary" size="xs" loading={saving} onClick={handleSave}>
              <Save className="h-3.5 w-3.5" />
              Guardar Cambios
            </Button>
          </div>
        </div>
      )}

      {/* Accessible Confirmation Modal for Reset */}
      <Modal
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        title="Restablecer Overrides SQLite"
        subtitle="Esta acción revertirá las preferencias guardadas en SQLite a los valores base."
        size="sm"
        borderTone="default"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setResetConfirmOpen(false)}>
              Cancelar
            </Button>
            <Button variant="danger" size="sm" loading={resetting} onClick={handleResetEnv}>
              <RotateCcw className="h-3.5 w-3.5" />
              Sí, Restablecer
            </Button>
          </>
        }
      >
        <p className="text-xs text-slate-300 leading-relaxed">
          Se eliminarán los overrides de <code className="text-signal">user_settings</code> (host GNS3,
          credenciales, proveedor IA, API keys y estado de asistente) para volver a la configuración
          base de <code className="text-slate-200">.env</code> o valores por defecto. Tu progreso
          académico en lecciones, laboratorios y exámenes permanecerá intacto.
        </p>
      </Modal>
    </div>
  );
}

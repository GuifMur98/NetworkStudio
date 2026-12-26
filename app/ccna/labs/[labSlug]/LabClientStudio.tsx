"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Play,
  Square,
  RotateCcw,
  ExternalLink,
  Terminal,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Clock,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Copy,
  Check,
  AlertTriangle,
  Server,
  Activity,
  Wand2,
  Bot,
  Columns2,
  Rows2,
} from "lucide-react";
import { Lab } from "@/lib/content";
import { TopologyViewer, ActiveDeviceInfo, ActiveLinkInfo } from "@/components/TopologyViewer";
import { ConsoleTerminalModal, ConsoleTarget } from "@/components/ConsoleTerminalModal";
import { PacketCapturePanel, CaptureTarget } from "@/components/PacketCapturePanel";
import { LabTutorDrawer } from "@/components/LabTutorDrawer";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { notifyToast } from "@/lib/toast";
import { copyToClipboard } from "@/lib/clipboard";

interface Props {
  lab: Lab;
  prevLab: { slug: string; title: string } | null;
  nextLab: { slug: string; title: string } | null;
  trackTitle?: string;
  trackHref?: string;
}

export function LabClientStudio({
  lab,
  prevLab,
  nextLab,
  trackTitle = "CCNA",
  trackHref = "/ccna",
}: Props) {
  // Estado de despliegue GNS3
  const [deployLoading, setDeployLoading] = useState(false);
  const [deployedProject, setDeployedProject] = useState<{
    projectId: string;
    gns3Host: string;
    webProjectUrl: string;
    devices: {
      nodeId?: string;
      name: string;
      status: string;
      consolePort?: number;
      telnetUrl?: string | null;
      webUrl?: string;
      webConsoleUrl?: string;
    }[];
    links?: ActiveLinkInfo[];
  } | null>(null);
  const [deployError, setDeployError] = useState<string | null>(null);
  const [consoleTarget, setConsoleTarget] = useState<ConsoleTarget | null>(null);
  const [captureTarget, setCaptureTarget] = useState<CaptureTarget | null>(null);
  const [applyingInitial, setApplyingInitial] = useState(false);
  const [initialAppliedMsg, setInitialAppliedMsg] = useState<string | null>(null);
  const [tutorOpen, setTutorOpen] = useState(false);

  // Estado de evaluación
  const [evaluating, setEvaluating] = useState(false);
  const [evalResult, setEvalResult] = useState<{
    earnedPoints: number;
    totalPoints: number;
    percentage: number;
    completed: boolean;
    results: {
      id: number;
      device: string;
      command: string;
      passed: boolean;
      points: number;
      maxPoints: number;
      missing: string[];
      outputPreview?: string;
    }[];
  } | null>(null);

  // Textos de configuración pegados manualmente para evaluación offline/alternativa
  const [manualConfigs, setManualConfigs] = useState<Record<string, string>>({});
  const [showSolution, setShowSolution] = useState(false);
  const [completedTasks, setCompletedTasks] = useState<Record<number, boolean>>({});
  const [activeTab, setActiveTab] = useState<"guide" | "eval" | "solution">("guide");
  const [splitView, setSplitView] = useState(true);
  const [copiedPort, setCopiedPort] = useState<number | null>(null);
  const [preflight, setPreflight] = useState<{
    online: boolean;
    readyCount: number;
    totalDevices: number;
    estimatedRamMb: number;
    missingTemplates: string[];
  } | null>(null);

  // Detectar si el laboratorio ya está activo en GNS3 y restaurar progreso de tareas
  useEffect(() => {
    fetch(`/api/gns3/deploy?labSlug=${encodeURIComponent(lab.slug)}`)
      .then((res) => res.json())
      .then((d) => {
        if (d.deployed) {
          setDeployedProject(d);
        }
      })
      .catch(() => {});

    fetch("/api/progress")
      .then((res) => res.json())
      .then((data) => {
        const entry = (data.labs || []).find((l: any) => l.lab_slug === lab.slug);
        if (entry?.tasks_checked) {
          try {
            const parsed = JSON.parse(entry.tasks_checked);
            if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
              setCompletedTasks(parsed);
            }
          } catch {}
        }
      })
      .catch(() => {});

    fetch("/api/gns3/catalog")
      .then((res) => res.json())
      .then((d) => {
        const list: any[] = Array.isArray(d.catalog) ? d.catalog : [];
        let ready = 0;
        let estRam = 0;
        const missing: string[] = [];
        const defaultRam = (tpl: string) => {
          const t = tpl.toLowerCase();
          if (t.includes("ftd") || t.includes("fmc")) return 4096;
          if (t.includes("c8000") || t.includes("csr1000") || t.includes("nexus")) return 3072;
          if (t.includes("forti") || t.includes("vwlc") || t.includes("asav") || t.includes("pfsense")) return 2048;
          if (t.includes("linux") || t.includes("ubuntu") || t.includes("noble") || t.includes("viptela")) return 1024;
          if (t.includes("vios")) return 512;
          return 128;
        };
        for (const dev of lab.devices) {
          const req = dev.template.toLowerCase();
          const match = list.find((c) => {
            if (!c.available) return false;
            const n = String(c.name || "").toLowerCase();
            if (n === req) return true;
            if (req === "vwlc" && n.includes("vwlc")) return true;
            if (req.includes("fortigate") && n.includes("fortigate")) return true;
            if (req.includes("fortimanager") && (n.includes("fortimanager") || n.includes("fmg"))) return true;
            if (req.includes("fortianalyzer") && (n.includes("fortianalyzer") || n.includes("faz"))) return true;
            if (req.includes("ftd") && n.includes("ftd")) return true;
            if (req.includes("fmc") && n.includes("fmc")) return true;
            if (req.includes("pfsense") && n.includes("pfsense")) return true;
            if (req.includes("c8000") && n.includes("c8000")) return true;
            if (req.includes("csr1000") && n.includes("csr1000")) return true;
            if (req.includes("nexus") && n.includes("nexus")) return true;
            if (req.includes("vbond") && n.includes("vbond")) return true;
            if (req.includes("vedge") && n.includes("vedge")) return true;
            if (req.includes("noble") && (n.includes("noble") || n.includes("linux"))) return true;
            if (req.includes("ubuntu-wireless") && n.includes("ubuntu")) return true;
            if (req.includes("ethernet switch") && n.includes("ethernet switch")) return true;
            return false;
          });
          if (match) {
            ready++;
            estRam += typeof match.ram === "number" && match.ram > 0 ? match.ram : defaultRam(dev.template);
          } else {
            estRam += defaultRam(dev.template);
            if (!missing.includes(dev.template)) missing.push(dev.template);
          }
        }
        setPreflight({
          online: !!d.online,
          readyCount: ready,
          totalDevices: lab.devices.length,
          estimatedRamMb: estRam,
          missingTemplates: missing,
        });
      })
      .catch(() => {});
  }, [lab.slug, lab.devices]);

  const handleToggleTask = (idx: number, checked: boolean) => {
    const next = { ...completedTasks, [idx]: checked };
    setCompletedTasks(next);
    fetch("/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "lab_tasks",
        payload: { labSlug: lab.slug, tasksChecked: next },
      }),
    }).catch(() => {});
  };

  // Desplegar / Iniciar en GNS3
  const handleDeploy = async (action = "start") => {
    try {
      setDeployLoading(true);
      setDeployError(null);
      const res = await fetch("/api/gns3/deploy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ labSlug: lab.slug, action }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "Error al desplegar en GNS3");
      }

      if (action === "stop") {
        setDeployedProject((prev) =>
          prev
            ? {
                ...prev,
                devices: prev.devices.map((d) => ({ ...d, status: "stopped" })),
              }
            : null
        );
      } else {
        setDeployedProject(data);
      }
      return data;
    } catch (e: any) {
      setDeployError(e.message);
      return null;
    } finally {
      setDeployLoading(false);
    }
  };

  // Control por nodo individual (start / stop / reload)
  const handleNodeAction = async (deviceName: string, action: "start" | "stop" | "reload") => {
    if (!deployedProject?.projectId) return;
    const dev = deployedProject.devices.find((d) => d.name === deviceName);
    if (!dev?.nodeId) return;

    try {
      setDeployError(null);
      const res = await fetch("/api/gns3/node", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: deployedProject.projectId,
          nodeId: dev.nodeId,
          action,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error);

      setDeployedProject((prev) =>
        prev
          ? {
              ...prev,
              devices: prev.devices.map((d) => (d.name === deviceName ? data.node : d)),
            }
          : prev
      );
    } catch (e: any) {
      setDeployError(e.message);
    }
  };

  // Abrir consola CLI interactiva (inicia el lab automáticamente si estaba apagado)
  const handleOpenConsole = async (deviceName: string) => {
    let proj = deployedProject;
    let dev = proj?.devices.find((d) => d.name === deviceName);

    if (!proj || !dev || dev.status !== "started") {
      const started = await handleDeploy("start");
      if (!started) return;
      proj = started;
      dev = proj?.devices.find((d) => d.name === deviceName);
    }

    if (!proj || !dev?.consolePort) {
      setDeployError(`El dispositivo ${deviceName} no tiene puerto Telnet activo todavía.`);
      return;
    }

    const spec = lab.devices.find((d) => d.name === deviceName);
    setConsoleTarget({
      deviceName,
      template: spec?.template || "router",
      consolePort: dev.consolePort,
      gns3Host: proj.gns3Host,
      webConsoleUrl: dev.webConsoleUrl,
      sessionKey: `${lab.slug}:${deviceName}`,
    });
  };

  // Captura de paquetes Wireshark por enlace
  const handleStartCapture = async (linkId: string, label: string) => {
    if (!deployedProject?.projectId) return;
    try {
      const res = await fetch("/api/gns3/capture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: deployedProject.projectId,
          linkId,
          action: "start",
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "No se pudo iniciar la captura");
      setDeployedProject((prev) =>
        prev
          ? {
              ...prev,
              links: (prev.links || []).map((l) =>
                l.linkId === linkId ? { ...l, capturing: true } : l
              ),
            }
          : prev
      );
      setCaptureTarget({
        projectId: deployedProject.projectId,
        linkId,
        label,
        capturing: true,
      });
    } catch (e: any) {
      setDeployError(e.message);
    }
  };

  const handleStopCapture = async (linkId: string) => {
    if (!deployedProject?.projectId) return;
    try {
      const res = await fetch("/api/gns3/capture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: deployedProject.projectId,
          linkId,
          action: "stop",
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "No se pudo detener la captura");
      setDeployedProject((prev) =>
        prev
          ? {
              ...prev,
              links: (prev.links || []).map((l) =>
                l.linkId === linkId ? { ...l, capturing: false } : l
              ),
            }
          : prev
      );
      setCaptureTarget((prev) => (prev && prev.linkId === linkId ? { ...prev, capturing: false } : prev));
    } catch (e: any) {
      setDeployError(e.message);
    }
  };

  const handleApplyInitial = async () => {
    try {
      setApplyingInitial(true);
      setInitialAppliedMsg(null);
      setDeployError(null);
      const res = await fetch("/api/gns3/deploy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ labSlug: lab.slug, action: "apply_initial" }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "Error al aplicar IPs base");
      const count = Array.isArray(data.applied) ? data.applied.filter((x: any) => x.ok).length : 0;
      setInitialAppliedMsg(`Configuración base aplicada en ${count} equipo(s).`);
    } catch (e: any) {
      setDeployError(e.message);
    } finally {
      setApplyingInitial(false);
    }
  };

  // Evaluar comprobaciones
  const handleEvaluate = async () => {
    try {
      setEvaluating(true);
      const res = await fetch("/api/gns3/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          labSlug: lab.slug,
          configs: manualConfigs,
        }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "Error al evaluar comprobaciones");
      }

      setEvalResult(data);
      setActiveTab("eval");
      window.dispatchEvent(new Event("ns:progress-updated"));
    } catch (e: any) {
      notifyToast(`Error de evaluación: ${e.message}`, "error", 4200);
    } finally {
      setEvaluating(false);
    }
  };

  const copyTelnet = async (port: number) => {
    const host = deployedProject?.gns3Host || "localhost";
    const ok = await copyToClipboard(`telnet ${host} ${port}`);
    if (!ok) {
      notifyToast("No se pudo copiar el comando telnet", "error", 2200);
      return;
    }
    setCopiedPort(port);
    notifyToast("Comando telnet copiado", "info", 1800);
    setTimeout(() => setCopiedPort(null), 2000);
  };

  // Mapear activeDevices para el TopologyViewer
  const activeDeviceMap: Record<string, ActiveDeviceInfo> = {};
  if (deployedProject) {
    deployedProject.devices.forEach((d) => {
      activeDeviceMap[d.name] = {
        nodeId: d.nodeId,
        status: d.status,
        consolePort: d.consolePort,
        telnetUrl: d.telnetUrl,
        webConsoleUrl: d.webConsoleUrl,
      };
    });
  }
  const hasRunningNodes = !!deployedProject?.devices?.some((d) => d.status === "started");

  return (
    <div className={`mx-auto px-4 py-7 sm:px-6 lg:px-8 space-y-6 ${splitView ? "max-w-[1580px]" : "max-w-7xl"}`}>
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-2 text-xs text-slate-500 font-mono">
        <Link href="/" className="hover:text-signal transition">
          Inicio
        </Link>
        <span>/</span>
        <Link href={trackHref} className="hover:text-signal transition">
          {trackTitle}
        </Link>
        <span>/</span>
        <Link href={`${trackHref}#labs`} className="hover:text-signal transition">
          Laboratorios
        </Link>
        <span>/</span>
        <span className="text-slate-300 font-medium">Lab {lab.order}: {lab.title}</span>
      </nav>

      {/* Lab Header */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 border-b border-ink-800 pb-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-signal/20 px-2.5 py-0.5 text-xs font-mono font-bold text-signal">
              Lab {lab.order}
            </span>
            <span className="rounded bg-ink-900 border border-ink-800 px-2 py-0.5 text-xs font-mono text-slate-300 capitalize">
              {lab.level}
            </span>
            <span className="flex items-center gap-1 rounded bg-ink-900 border border-ink-800 px-2 py-0.5 text-xs font-mono text-slate-400">
              <Clock className="h-3 w-3 text-signal" />
              {lab.duration} min
            </span>
            {lab.examTopics.map((top) => (
              <span
                key={top}
                className="rounded bg-ink-900 border border-ink-800 px-2 py-0.5 text-xs font-mono text-slate-400"
              >
                Cisco {top}
              </span>
            ))}
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {lab.title}
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 max-w-3xl leading-relaxed">
            {lab.summary}
          </p>
        </div>

        {/* Credentials badge */}
        <div className="rounded-xl border border-ink-800 bg-ink-900/80 p-3.5 text-xs font-mono shrink-0 space-y-1">
          <div className="text-[11px] text-slate-500 uppercase font-semibold">Credenciales del Lab:</div>
          <div className="text-slate-300">Usuario: <strong className="text-white">admin</strong> / <strong className="text-white">cisco</strong></div>
          <div className="text-slate-300">Enable Secret: <strong className="text-signal">class</strong> o <strong className="text-signal">cisco123</strong></div>
        </div>
      </div>

      {/* GNS3 Management Console */}
      <div className="rounded-2xl border border-ink-800 bg-ink-900/90 p-5 space-y-4 shadow-xl">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-ink-700 bg-ink-950 text-signal">
              <Server className="h-5 w-5" />
              <span
                className={`absolute -top-1 -right-1 h-3 w-3 rounded-full ${
                  hasRunningNodes ? "bg-emerald-400 animate-pulse" : deployedProject ? "bg-amber-400" : "bg-slate-600"
                }`}
              />
            </div>
            <div>
              <div className="text-sm font-bold text-white flex items-center gap-2">
                Entorno GNS3 ({deployedProject?.gns3Host || "Servidor Local"})
                {deployedProject && (
                  <span
                    className={`rounded text-[11px] font-mono px-2 py-0.5 ${
                      hasRunningNodes
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-amber-500/20 text-amber-300"
                    }`}
                  >
                    {hasRunningNodes ? "Activo" : "Detenido"}: {deployedProject.projectId.slice(0, 8)}...
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-400">
                {hasRunningNodes
                  ? "Haz doble clic o clic derecho en cualquier equipo de la topología para abrir su consola CLI."
                  : "Despliega los dispositivos y enlaces con un solo clic."}
              </div>
              {preflight && (
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                  <span
                    className={`rounded-md border px-2 py-0.5 ${
                      !preflight.online
                        ? "border-slate-700 bg-slate-900 text-slate-400"
                        : preflight.missingTemplates.length === 0
                          ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                          : "border-amber-500/40 bg-amber-500/10 text-amber-300"
                    }`}
                  >
                    {!preflight.online
                      ? `Pre-Flight: GNS3 offline · ~${(preflight.estimatedRamMb / 1024).toFixed(1)} GB RAM req.`
                      : preflight.missingTemplates.length === 0
                        ? `Pre-Flight OK · ${preflight.readyCount}/${preflight.totalDevices} imágenes listas · ~${(preflight.estimatedRamMb / 1024).toFixed(1)} GB RAM`
                        : `Pre-Flight: faltan (${preflight.missingTemplates.join(", ")}) · ~${(preflight.estimatedRamMb / 1024).toFixed(1)} GB RAM`}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {!hasRunningNodes ? (
              <>
                <button
                  onClick={() => handleDeploy("start")}
                  disabled={deployLoading}
                  className="flex items-center gap-2 rounded-xl bg-signal px-5 py-2.5 text-xs font-bold text-ink-950 transition hover:bg-signal-dim disabled:opacity-50 shadow-glow"
                >
                  <Play className="h-4 w-4 fill-current" />
                  {deployLoading ? "Aprovisionando en GNS3..." : "Iniciar Laboratorio en GNS3"}
                </button>
                {deployedProject && (
                  <a
                    href={deployedProject.webProjectUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-ink-850 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-signal hover:text-signal"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Abrir GNS3 Web UI
                  </a>
                )}
              </>
            ) : (
              <>
                <button
                  onClick={() => handleDeploy("stop")}
                  disabled={deployLoading}
                  className="flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-bold text-rose-300 transition hover:bg-rose-500/20"
                >
                  <Square className="h-3.5 w-3.5" />
                  Detener
                </button>
                <button
                  onClick={() => handleDeploy("reset")}
                  disabled={deployLoading}
                  className="flex items-center gap-1.5 rounded-xl border border-ink-700 bg-ink-800 px-3.5 py-2 text-xs font-semibold text-slate-300 transition hover:text-white"
                  title="Borrar y recrear topología limpia"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reiniciar
                </button>
                {(lab.addressing.length > 0 || lab.initialConfigs) && (
                  <button
                    onClick={handleApplyInitial}
                    disabled={applyingInitial}
                    className="flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/10 px-3.5 py-2 text-xs font-semibold text-indigo-300 transition hover:bg-indigo-500/20 disabled:opacity-50"
                    title="Empujar IPs de interfaz iniciales por Telnet (opcional)"
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    {applyingInitial ? "Inyectando..." : "Inyectar IPs Base"}
                  </button>
                )}
                <a
                  href={deployedProject!.webProjectUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 rounded-xl border border-signal/40 bg-signal/15 px-4 py-2 text-xs font-bold text-signal transition hover:bg-signal/25"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Abrir GNS3 Web UI
                </a>
              </>
            )}
            <button
              onClick={() => setTutorOpen(true)}
              className="flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/20"
            >
              <Bot className="h-3.5 w-3.5" />
              Pedir Pista al Tutor IA
            </button>
          </div>
        </div>

        {/* Error message if deploy fails */}
        {deployError && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-950/20 p-3 text-xs text-rose-300 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{deployError}</span>
          </div>
        )}

        {initialAppliedMsg && (
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/20 p-3 text-xs text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{initialAppliedMsg}</span>
          </div>
        )}

        {/* Dispositivos y puertos Telnet activos */}
        {deployedProject && (
          <div className="pt-3 border-t border-ink-800 space-y-2">
            <div className="text-xs font-semibold text-slate-300">
              Acceso Directo a Consolas (Terminal Integrada / GNS3 Web / Telnet):
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
              {deployedProject.devices.map((d) => (
                <div
                  key={d.name}
                  className="rounded-xl border border-slate-800 bg-[#05080f] p-2.5 text-center space-y-2"
                >
                  <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-white">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        d.status === "started" ? "bg-emerald-400 animate-pulse" : "bg-rose-400"
                      }`}
                    />
                    {d.name}
                  </div>
                  <div className="text-[11px] font-mono text-signal">
                    Puerto: {d.consolePort || "N/A"}
                  </div>
                  <div className="space-y-1">
                    {d.consolePort && d.status === "started" && (
                      <button
                        onClick={() => handleOpenConsole(d.name)}
                        className="flex items-center justify-center gap-1 w-full rounded-lg bg-signal/15 border border-signal/40 py-1.5 text-[11px] font-bold text-signal hover:bg-signal hover:text-ink-950 transition"
                      >
                        <Terminal className="h-3 w-3" />
                        <span>Abrir Consola</span>
                      </button>
                    )}
                    {d.consolePort && (
                      <button
                        onClick={() => copyTelnet(d.consolePort!)}
                        className="flex items-center justify-center gap-1 w-full rounded-lg border border-slate-800 bg-ink-900 py-1 text-[10px] text-slate-400 hover:border-signal hover:text-signal transition"
                        title="Copiar comando telnet"
                      >
                        {copiedPort === d.consolePort ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-400" />
                            <span>¡Copiado!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>telnet :{d.consolePort}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Split-View vs Stacked Layout Container */}
      <div className={splitView ? "grid grid-cols-1 xl:grid-cols-12 gap-6 items-start" : "space-y-6"}>
        {/* Left Pane: Visor SVG de Topología + Inspector PCAP */}
        <div className={splitView ? "xl:col-span-6 xl:sticky xl:top-16 space-y-4" : "space-y-4"}>
          <div className="flex items-center justify-end xl:flex">
            <button
              type="button"
              onClick={() => setSplitView((v) => !v)}
              className="hidden xl:inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#070c16] px-2.5 py-1 font-mono text-[11px] text-slate-300 hover:border-signal hover:text-signal transition"
              title={splitView ? "Cambiar a vista apilada (topología ancha)" : "Cambiar a vista dividida Dual-Pane"}
            >
              {splitView ? <Rows2 className="h-3.5 w-3.5 text-signal" /> : <Columns2 className="h-3.5 w-3.5 text-signal" />}
              <span>{splitView ? "Vista Apilada" : "Vista Dual-Pane"}</span>
            </button>
          </div>
          <TopologyViewer
        devices={lab.devices}
        links={lab.links}
        addressing={lab.addressing}
        activeDevices={activeDeviceMap}
        activeLinks={deployedProject?.links || []}
        gns3Host={deployedProject?.gns3Host}
        onOpenConsole={handleOpenConsole}
        onNodeAction={handleNodeAction}
        onStartCapture={handleStartCapture}
        onStopCapture={handleStopCapture}
        onOpenCapture={(linkId, label, capturing) => {
          if (deployedProject?.projectId) {
            setCaptureTarget({
              projectId: deployedProject.projectId,
              linkId,
              label,
              capturing,
            });
          }
        }}
        onStartLab={() => handleDeploy("start")}
      />

      {/* Inspector Wireshark en vivo (al hacer clic derecho en cualquier enlace) */}
      <PacketCapturePanel
        target={captureTarget}
        onStopCapture={handleStopCapture}
        onClose={() => setCaptureTarget(null)}
      />
        </div>

        {/* Right Pane: Guía / Evaluación / Solución */}
        <div className={splitView ? "xl:col-span-6 space-y-5 min-w-0" : "space-y-6"}>
      {/* Tab bar inferior: Guía / Evaluación / Solución */}
      <div
        role="tablist"
        aria-label="Secciones del laboratorio"
        className="flex flex-wrap overflow-x-auto border-b border-ink-800 text-xs font-semibold"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "guide"}
          onClick={() => setActiveTab("guide")}
          className={`flex items-center gap-2 border-b-2 px-3.5 sm:px-5 py-3 whitespace-nowrap transition ${
            activeTab === "guide"
              ? "border-signal text-signal font-bold"
              : "border-transparent text-slate-400 hover:text-white"
          }`}
        >
          <Terminal className="h-4 w-4 shrink-0" />
          <span>Guía de Laboratorio &amp; Tareas</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "eval"}
          onClick={() => setActiveTab("eval")}
          className={`flex items-center gap-2 border-b-2 px-3.5 sm:px-5 py-3 whitespace-nowrap transition ${
            activeTab === "eval"
              ? "border-signal text-signal font-bold"
              : "border-transparent text-slate-400 hover:text-white"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Evaluación ({lab.checks.length})</span>
          {evalResult && (
            <span
              className={`rounded-full px-1.5 py-0.2 text-[10px] font-mono ${
                evalResult.completed
                  ? "bg-emerald-500/20 text-emerald-300"
                  : "bg-amber-500/20 text-amber-300"
              }`}
            >
              {evalResult.percentage}%
            </span>
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "solution"}
          onClick={() => setActiveTab("solution")}
          className={`flex items-center gap-2 border-b-2 px-3.5 sm:px-5 py-3 whitespace-nowrap transition ${
            activeTab === "solution"
              ? "border-signal text-signal font-bold"
              : "border-transparent text-slate-400 hover:text-white"
          }`}
        >
          <Eye className="h-4 w-4 shrink-0" />
          <span>Solución Técnica Oficial</span>
        </button>
      </div>

      {/* CONTENIDO TAB 1: GUÍA & TAREAS */}
      {activeTab === "guide" && (
        <div className="space-y-6">
          {/* Tareas Interactivas */}
          <div className="rounded-xl border border-ink-800 bg-ink-900/60 p-5 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-signal flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              Checklist de Tareas del Laboratorio:
            </h3>
            <div className="space-y-2">
              {lab.tasks.map((task, idx) => (
                <label
                  key={idx}
                  className="flex items-start gap-3 rounded-lg border border-ink-800/80 bg-ink-950/60 p-3 text-xs text-slate-200 cursor-pointer hover:border-slate-700 transition"
                >
                  <input
                    type="checkbox"
                    checked={!!completedTasks[idx]}
                    onChange={(e) => handleToggleTask(idx, e.target.checked)}
                    className="mt-0.5 rounded border-ink-700 bg-ink-900 text-signal focus:ring-0"
                  />
                  <span
                    className={
                      completedTasks[idx] ? "line-through text-slate-500" : "leading-relaxed"
                    }
                  >
                    <strong className="text-signal font-mono mr-1.5">{idx + 1}.</strong>
                    {task}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Guía Markdown */}
          <article className="noc-panel rounded-2xl p-6 sm:p-8 min-w-0 overflow-hidden">
            <MarkdownRenderer content={lab.guide} />
          </article>
        </div>
      )}

      {/* CONTENIDO TAB 2: EVALUACIÓN AUTOMÁTICA */}
      {activeTab === "eval" && (
        <div className="space-y-6">
          <div className="rounded-xl border border-ink-800 bg-ink-900/60 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-signal" />
                Evaluador Automático de Comprobaciones CLI
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Envía comandos a los dispositivos virtuales en GNS3 por Telnet y verifica que las configuraciones sean correctas.
              </p>
            </div>

            <button
              onClick={handleEvaluate}
              disabled={evaluating}
              className="flex items-center gap-2 rounded-xl bg-signal px-6 py-2.5 text-xs font-bold text-ink-950 transition hover:bg-signal-dim disabled:opacity-50 shadow-glow shrink-0"
            >
              {evaluating ? "Evaluando en GNS3..." : "Comprobar Laboratorio Ahora"}
            </button>
          </div>

          {/* Resultados de comprobación */}
          {evalResult && (
            <div className="rounded-xl border border-ink-800 bg-ink-900/80 p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-ink-800 pb-4">
                <div>
                  <div className="text-xs text-slate-400 font-mono">Puntuación Total Obtenida:</div>
                  <div className="text-2xl font-extrabold text-white">
                    {evalResult.earnedPoints} / {evalResult.totalPoints} puntos (
                    <span
                      className={
                        evalResult.completed ? "text-emerald-400" : "text-amber-400"
                      }
                    >
                      {evalResult.percentage}%
                    </span>
                    )
                  </div>
                </div>

                <div
                  className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-bold ${
                    evalResult.completed
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                      : "border-amber-500/40 bg-amber-500/10 text-amber-300"
                  }`}
                >
                  {evalResult.completed ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      <span>¡Laboratorio Aprobado con Éxito! (&gt;= 80%)</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-4 w-4 text-amber-400" />
                      <span>Puntaje Insuficiente. Revisa los fallos abajo.</span>
                    </>
                  )}
                </div>
              </div>

              {/* Lista de checks */}
              <div className="space-y-3">
                {evalResult.results.map((c) => (
                  <div
                    key={c.id}
                    className={`rounded-lg border p-3.5 text-xs space-y-1.5 transition ${
                      c.passed
                        ? "border-emerald-500/40 bg-emerald-950/20"
                        : "border-rose-500/40 bg-rose-950/20"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 font-mono font-bold text-white">
                        {c.passed ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                        ) : (
                          <XCircle className="h-4 w-4 text-rose-400" />
                        )}
                        <span>{c.device}</span>
                        <span className="text-slate-500 font-normal">›</span>
                        <span className="text-signal">{c.command}</span>
                      </div>
                      <span className="font-mono text-slate-300">
                        {c.points}/{c.maxPoints} pts
                      </span>
                    </div>

                    {!c.passed && c.missing.length > 0 && (
                      <div className="text-[11px] text-rose-300 pl-6">
                        No se encontró en la salida:{" "}
                        <span className="font-mono bg-ink-950 px-1 py-0.5 rounded text-rose-200">
                          {c.missing.join(", ")}
                        </span>
                      </div>
                    )}

                    {c.outputPreview && (
                      <details className="pl-6 pt-1" open={!c.passed}>
                        <summary className="cursor-pointer font-mono text-[10px] text-slate-400 hover:text-signal">
                          Ver salida CLI capturada
                        </summary>
                        <pre className="mt-1.5 max-h-40 overflow-auto rounded-lg border border-slate-800 bg-[#04070d] p-2.5 font-mono text-[11px] text-slate-300 whitespace-pre-wrap">
                          {c.outputPreview}
                        </pre>
                      </details>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Opción de comprobación alternativa pegando running-config */}
          <details className="rounded-xl border border-ink-800 bg-ink-900/40 p-4 text-xs">
            <summary className="cursor-pointer font-semibold text-slate-300 hover:text-signal">
              ¿No tienes Telnet activo? Pegar running-config manualmente para evaluar
            </summary>
            <div className="mt-4 space-y-3">
              <p className="text-slate-400">
                Pega la salida del comando <code className="text-signal font-mono">show running-config</code> de cada dispositivo para ejecutar la comprobación de sintaxis:
              </p>
              {lab.devices.map((d) => (
                <div key={d.name} className="space-y-1">
                  <label
                    htmlFor={`manual-cfg-${d.name}`}
                    className="text-[11px] font-mono font-bold text-slate-300"
                  >
                    Configuración de {d.name}:
                  </label>
                  <textarea
                    id={`manual-cfg-${d.name}`}
                    rows={4}
                    value={manualConfigs[d.name] || ""}
                    onChange={(e) =>
                      setManualConfigs((prev) => ({ ...prev, [d.name]: e.target.value }))
                    }
                    placeholder={`Pega el show run de ${d.name}...`}
                    className="w-full rounded-md border border-ink-800 bg-ink-950 p-2 text-xs font-mono text-slate-200 focus:border-signal focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </details>
        </div>
      )}

      {/* CONTENIDO TAB 3: SOLUCIÓN OFICIAL */}
      {activeTab === "solution" && (
        <div className="space-y-6">
          <div className="rounded-xl border border-ink-800 bg-ink-900/60 p-5 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Eye className="h-4 w-4 text-signal" />
                Solución Técnica y Comandos Paso a Paso
              </h3>
              <p className="text-xs text-slate-400">
                Se recomienda intentar resolver el laboratorio de forma autónoma antes de consultar la solución.
              </p>
            </div>

            <button
              onClick={() => setShowSolution(!showSolution)}
              className="flex items-center gap-1.5 rounded-lg border border-ink-700 bg-ink-800 px-4 py-2 text-xs font-bold text-slate-200 hover:text-white transition"
            >
              {showSolution ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" /> Ocultar Solución
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" /> Revelar Solución Oficial
                </>
              )}
            </button>
          </div>

          {showSolution ? (
            <article className="noc-panel rounded-2xl p-6 sm:p-8 min-w-0 overflow-hidden">
              <MarkdownRenderer content={lab.solution} />
            </article>
          ) : (
            <div className="rounded-xl border border-dashed border-ink-800 p-8 text-center text-xs text-slate-500">
              Haz clic en &quot;Revelar Solución Oficial&quot; para consultar los comandos de configuración de todos los equipos.
            </div>
          )}
        </div>
      )}
        </div>
      </div>

      {/* Footer de navegación de laboratorios */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-ink-800 text-xs">
        {prevLab ? (
          <Link
            href={`${trackHref}/labs/${prevLab.slug}`}
            className="flex items-center gap-2 rounded-xl border border-ink-800 bg-ink-900 px-4 py-2.5 text-slate-300 hover:border-signal hover:text-white transition w-full sm:w-auto"
          >
            <ArrowLeft className="h-4 w-4" />
            <div className="text-left">
              <div className="text-[10px] text-slate-500 uppercase font-mono">Lab Anterior</div>
              <div className="font-semibold line-clamp-1">{prevLab.title}</div>
            </div>
          </Link>
        ) : (
          <div />
        )}

        {nextLab ? (
          <Link
            href={`${trackHref}/labs/${nextLab.slug}`}
            className="flex items-center gap-2 rounded-xl border border-ink-800 bg-ink-900 px-4 py-2.5 text-slate-300 hover:border-signal hover:text-white transition w-full sm:w-auto justify-end text-right"
          >
            <div className="text-right">
              <div className="text-[10px] text-slate-500 uppercase font-mono">Siguiente Lab</div>
              <div className="font-semibold line-clamp-1">{nextLab.title}</div>
            </div>
            <ArrowRight className="h-4 w-4" />
          </Link>
        ) : (
          <Link
            href="/exam/ccna"
            className="flex items-center gap-2 rounded-xl bg-signal px-4 py-2.5 font-bold text-ink-950 transition hover:bg-signal-dim shadow-glow"
          >
            <span>Realizar Examen de Prueba CCNA</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>
      {/* Modal de Consola CLI Interactiva */}
      <ConsoleTerminalModal
        target={consoleTarget}
        targets={(deployedProject?.devices || [])
          .filter((d) => !!d.consolePort)
          .map((d) => {
            const spec = lab.devices.find((x) => x.name === d.name);
            return {
              deviceName: d.name,
              template: spec?.template || "vios-l3",
              consolePort: d.consolePort!,
              gns3Host: deployedProject?.gns3Host || "localhost",
              webConsoleUrl: d.webConsoleUrl,
              sessionKey: `${lab.slug}:${d.name}`,
            };
          })}
        onSwitchTarget={setConsoleTarget}
        onClose={() => setConsoleTarget(null)}
      />

      {/* Cajón Lateral de Tutor IA Contextual */}
      <LabTutorDrawer
        open={tutorOpen}
        onClose={() => setTutorOpen(false)}
        labSlug={lab.slug}
        labTitle={lab.title}
        tasks={lab.tasks}
        addressing={lab.addressing}
        evalResult={evalResult}
      />
    </div>
  );
}

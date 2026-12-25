"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Cpu,
  FolderOpen,
  Power,
  RefreshCw,
  Search,
  Server,
  Terminal,
  Trash2,
} from "lucide-react";
import { Badge, Button, Panel } from "@/components/ui";
import type {
  DesktopProcessSnapshot,
  DesktopServerLogEntry,
  NetworkStudioDesktopBridge,
} from "@/lib/desktop-bridge";

declare global {
  interface Window {
    networkstudioDesktop?: NetworkStudioDesktopBridge;
  }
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

export default function MonitorPage() {
  const [processInfo, setProcessInfo] = useState<any>(null);
  const [desktopProcesses, setDesktopProcesses] = useState<DesktopProcessSnapshot | null>(null);
  const [logs, setLogs] = useState<DesktopServerLogEntry[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [autoScroll, setAutoScroll] = useState(true);
  const [streamFilter, setStreamFilter] = useState<"all" | "stdout" | "stderr" | "system">("all");
  const [logQuery, setLogQuery] = useState("");
  const logsEndRef = useRef<HTMLDivElement>(null);

  const loadSnapshot = useCallback(async (quiet = false) => {
    if (!quiet) setRefreshing(true);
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
        if (Array.isArray(dSnap.recentLogs)) {
          setLogs(dSnap.recentLogs);
        }
      }
    } finally {
      if (!quiet) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadSnapshot(false);
    const unsubLogs = window.networkstudioDesktop?.onServerLog?.((entry) => {
      setLogs((prev) => [...prev.slice(-299), entry]);
    });
    return () => {
      if (typeof unsubLogs === "function") unsubLogs();
    };
  }, [loadSnapshot]);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = setInterval(() => {
      loadSnapshot(true);
    }, 3000);
    return () => clearInterval(timer);
  }, [autoRefresh, loadSnapshot]);

  useEffect(() => {
    if (autoScroll && logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [logs, autoScroll]);

  const filteredLogs = useMemo(() => {
    const q = logQuery.trim().toLowerCase();
    return logs.filter((item) => {
      if (streamFilter !== "all" && item.stream !== streamFilter) return false;
      if (q && !item.line.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [logs, streamFilter, logQuery]);

  const totalChromiumRamMb = useMemo(() => {
    if (!desktopProcesses?.appMetrics) return 0;
    return Number(
      desktopProcesses.appMetrics.reduce((acc, m) => acc + (m.memoryMB || 0), 0).toFixed(1)
    );
  }, [desktopProcesses]);

  const serverData = desktopProcesses?.serverProcess || processInfo?.serverProcess;
  const isDesktop = typeof window !== "undefined" && !!window.networkstudioDesktop?.isDesktop;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-5">
      {/* Monitor Header */}
      <Panel variant="hero" className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <img
            src="/brand/networkstudio-icon.svg"
            alt="NetworkStudio"
            className="h-12 w-12 rounded-2xl border border-signal/35 shadow-glow shrink-0"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="signal">
                <Activity className="h-3 w-3" />
                MONITOR EN VIVO
              </Badge>
              <Badge tone="success">
                <CheckCircle2 className="h-3 w-3" />
                0 procesos ocultos
              </Badge>
              <Badge tone="neutral">
                v{desktopProcesses?.version || processInfo?.version || "1.2.0"}
              </Badge>
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-white mt-1.5 truncate">
              Monitor de Procesos y Consola del Servidor
            </h1>
            <p className="text-xs text-slate-300 mt-0.5">
              Telemetría en tiempo real de los ejecutables, ventanas y salida estándar de NetworkStudio en este equipo.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="secondary"
            size="sm"
            loading={refreshing}
            onClick={() => loadSnapshot(false)}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Actualizar
          </Button>

          {isDesktop ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.networkstudioDesktop?.focusMainWindow?.("/settings")}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Ir a Configuración
            </Button>
          ) : (
            <Link
              href="/settings#procesos"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/90 bg-[#05080f] px-3.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-signal/60 hover:text-signal transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver a Configuración
            </Link>
          )}

          {isDesktop && window.networkstudioDesktop?.quitAllProcesses && (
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
      </Panel>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <Panel className="p-3.5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
            App Principal
          </div>
          <div className="font-mono text-lg font-extrabold text-white mt-1 tabular-nums">
            {desktopProcesses?.mainProcess?.pid ? `PID ${desktopProcesses.mainProcess.pid}` : "Modo Web"}
          </div>
          <div className="font-mono text-[10px] text-signal truncate">
            {desktopProcesses?.mainProcess?.executable || "Navegador"}
          </div>
        </Panel>

        <Panel className="p-3.5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Servidor Next.js
          </div>
          <div className="font-mono text-lg font-extrabold text-white mt-1 tabular-nums">
            PID {serverData?.pid || "—"}
          </div>
          <div className="font-mono text-[10px] text-emerald-300 truncate">
            {serverData?.executable || serverData?.executableName || "NetworkStudio-Server"}
          </div>
        </Panel>

        <Panel className="p-3.5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Puerto & Uptime
          </div>
          <div className="font-mono text-lg font-extrabold text-signal mt-1 tabular-nums">
            :{serverData?.port || 3000}
          </div>
          <div className="font-mono text-[10px] text-slate-400">
            Activo {formatUptime(serverData?.uptimeSeconds || 0)}
          </div>
        </Panel>

        <Panel className="p-3.5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Memoria Server / UI
          </div>
          <div className="font-mono text-lg font-extrabold text-white mt-1 tabular-nums">
            {processInfo?.serverProcess?.memoryRssMb ?? "—"} MB
          </div>
          <div className="font-mono text-[10px] text-slate-400">
            {desktopProcesses ? `UI Chromium: ${totalChromiumRamMb} MB` : `Heap: ${processInfo?.serverProcess?.heapUsedMb ?? "—"} MB`}
          </div>
        </Panel>

        <Panel className="p-3.5 col-span-2 lg:col-span-1">
          <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Ventanas Activas
          </div>
          <div className="font-mono text-lg font-extrabold text-white mt-1 tabular-nums">
            {desktopProcesses?.activeWindows?.length ?? 1}
          </div>
          <div className="font-mono text-[10px] text-slate-400">
            Auto-refresco {autoRefresh ? "ON (3s)" : "Pausado"}
          </div>
        </Panel>
      </div>

      {/* Active Processes Table */}
      <Panel className="p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-sm sm:text-base font-bold text-white flex items-center gap-2">
            <Cpu className="h-4 w-4 text-signal" />
            Procesos Identificados en el Sistema
          </h2>
          <div className="flex items-center gap-3 text-xs font-mono">
            <label className="inline-flex items-center gap-2 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                className="rounded border-slate-700 bg-[#05080f] text-signal"
              />
              Auto-refresco (3s)
            </label>
            {isDesktop && serverData?.execPath && (
              <Button
                variant="outline"
                size="xs"
                onClick={() => window.networkstudioDesktop?.showItemInFolder?.(serverData.execPath)}
              >
                <FolderOpen className="h-3 w-3" />
                Ubicar Ejecutable
              </Button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#05080f]">
          <table className="w-full text-left text-xs font-mono">
            <thead className="border-b border-slate-800 bg-[#080d18] text-[11px] text-slate-400">
              <tr>
                <th className="px-4 py-2.5">Rol / Subproceso</th>
                <th className="px-4 py-2.5">Ejecutable</th>
                <th className="px-4 py-2.5">PID</th>
                <th className="px-4 py-2.5">Consumo / Puerto</th>
                <th className="px-4 py-2.5">Visibilidad</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-slate-200">
              {desktopProcesses?.mainProcess && (
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-white">Proceso Principal Desktop</td>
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
                <tr key={`${m.pid}-${m.type}`} className="text-slate-300">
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

        {desktopProcesses?.activeWindows && desktopProcesses.activeWindows.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {desktopProcesses.activeWindows.map((win) => (
              <div
                key={win.id}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-[#05080f] px-3 py-1.5 font-mono text-[11px] text-slate-300"
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    win.visible ? "bg-emerald-400" : "bg-amber-400"
                  }`}
                />
                <span className="truncate max-w-[280px]">{win.title}</span>
                <span className="text-slate-500">
                  {win.minimized ? "(Minimizada)" : win.visible ? "(Visible)" : "(Cerrándose)"}
                </span>
              </div>
            ))}
          </div>
        )}
      </Panel>

      {/* Live Server Console */}
      <Panel className="p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-sm sm:text-base font-bold text-white flex items-center gap-2">
            <Terminal className="h-4 w-4 text-signal" />
            Consola del Servidor en Vivo
            <Badge tone="neutral">{filteredLogs.length}</Badge>
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                value={logQuery}
                onChange={(e) => setLogQuery(e.target.value)}
                placeholder="Filtrar logs..."
                aria-label="Filtrar logs del servidor"
                className="rounded-lg border border-slate-700 bg-[#05080f] pl-8 pr-3 py-1 text-xs font-mono text-white focus:border-signal focus:outline-none w-40 sm:w-52"
              />
            </div>

            <div className="inline-flex rounded-lg border border-slate-800 bg-[#05080f] p-0.5 text-[11px] font-mono">
              {(["all", "stdout", "stderr", "system"] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => setStreamFilter(kind)}
                  className={`rounded-md px-2.5 py-1 capitalize transition ${
                    streamFilter === kind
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
                checked={autoScroll}
                onChange={(e) => setAutoScroll(e.target.checked)}
                className="rounded border-slate-700 bg-[#05080f] text-signal"
              />
              Auto-scroll
            </label>

            <Button variant="ghost" size="xs" onClick={() => setLogs([])}>
              <Trash2 className="h-3 w-3" />
              Limpiar
            </Button>
          </div>
        </div>

        <div className="noc-well h-72 overflow-y-auto p-3.5 font-mono text-[11px] space-y-1">
          {filteredLogs.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center text-slate-400 gap-1.5">
              <Server className="h-5 w-5 text-slate-500" />
              <p>
                {isDesktop
                  ? "Esperando eventos del servidor (NetworkStudio-Server.exe)..."
                  : "En modo navegador web, los logs de consola aparecen en la terminal visible de Next.js."}
              </p>
            </div>
          ) : (
            filteredLogs.map((entry, idx) => (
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
          <div ref={logsEndRef} />
        </div>
      </Panel>
    </div>
  );
}

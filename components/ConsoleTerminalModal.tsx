"use client";

import React, { useEffect, useRef, useState } from "react";
import "@xterm/xterm/css/xterm.css";
import {
  Terminal as TerminalIcon,
  X,
  ExternalLink,
  Copy,
  Check,
  Trash2,
  CornerDownLeft,
  RefreshCw,
  Maximize2,
  Minimize2,
  Minus,
  ClipboardPaste,
  MonitorUp,
  Download,
  Monitor,
  PlugZap,
  Unplug,
} from "lucide-react";
import { launchExternalConsole } from "@/lib/external-console";
import { copyToClipboard } from "@/lib/clipboard";
import { notifyToast } from "@/lib/toast";

export interface ConsoleTarget {
  deviceName: string;
  template: string;
  consolePort: number;
  consoleType?: string;
  gns3Host: string;
  webConsoleUrl?: string;
  sessionKey: string;
}

interface Props {
  target: ConsoleTarget | null;
  targets?: ConsoleTarget[];
  onSwitchTarget?: (next: ConsoleTarget) => void;
  onClose: () => void;
}

function getQuickCommands(template: string): { label: string; cmd: string }[] {
  const t = template.toLowerCase();
  if (t.includes("forti")) {
    return [
      { label: "sys status", cmd: "get system status\r\n" },
      { label: "fw policy", cmd: "show firewall policy\r\n" },
      { label: "routing table", cmd: "get router info routing-table all\r\n" },
    ];
  }
  if (t.includes("linux") || t.includes("noble") || t.includes("ubuntu") || t.includes("kali")) {
    return [
      { label: "ip addr", cmd: "ip -brief addr\r\n" },
      { label: "ip route", cmd: "ip route\r\n" },
      { label: "ss -tulnp", cmd: "ss -tulnp\r\n" },
    ];
  }
  return [
    { label: "sh ip int br", cmd: "show ip interface brief\r\n" },
    { label: "sh ip route", cmd: "show ip route\r\n" },
    { label: "sh run", cmd: "show running-config\r\n" },
  ];
}

export function ConsoleTerminalModal({ target, targets, onSwitchTarget, onClose }: Props) {
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [maximized, setMaximized] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [pasting, setPasting] = useState(false);
  const [viewMode, setViewMode] = useState<"terminal" | "webvnc">("terminal");
  const [reconnectTick, setReconnectTick] = useState(0);

  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<any>(null);
  const fitRef = useRef<any>(null);
  const sessionLogRef = useRef<string>("");

  const stripAnsi = (txt: string) =>
    txt.replace(/\x1B(?:[@-Z\\-_]|\[[0-?]*[ -/]*[@-~])/g, "");

  const sendRaw = async (data: string) => {
    if (!target) return;
    try {
      await fetch("/api/gns3/console", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          port: target.consolePort,
          action: "input",
          data,
        }),
      });
    } catch {}
  };

  useEffect(() => {
    if (target) {
      setMinimized(false);
      sessionLogRef.current = "";
      const cType = (target.consoleType || "").toLowerCase();
      setViewMode(cType === "vnc" || cType === "http" || cType === "https" ? "webvnc" : "terminal");
    }
  }, [target?.sessionKey, target?.consoleType]);

  useEffect(() => {
    if (!target || !containerRef.current || viewMode === "webvnc") return;

    let disposed = false;
    let es: EventSource | null = null;
    let resizeObs: ResizeObserver | null = null;
    let rafId = 0;

    setConnected(false);
    setError(null);

    const init = async () => {
      const [{ Terminal }, { FitAddon }] = await Promise.all([
        import("@xterm/xterm"),
        import("@xterm/addon-fit"),
      ]);

      if (disposed || !containerRef.current) return;

      containerRef.current.innerHTML = "";

      const term = new Terminal({
        cursorBlink: true,
        fontFamily: 'var(--font-mono), "JetBrains Mono", ui-monospace, monospace',
        fontSize: 13.5,
        lineHeight: 1.25,
        scrollback: 5000,
        theme: {
          background: "#03050a",
          foreground: "#e2f8f3",
          cursor: "#38f0c8",
          selectionBackground: "rgba(56, 240, 200, 0.28)",
          black: "#0f172a",
          red: "#fb7185",
          green: "#34d399",
          yellow: "#fbbf24",
          blue: "#60a5fa",
          magenta: "#c084fc",
          cyan: "#38f0c8",
          white: "#e2e8f0",
        },
      });

      const fitAddon = new FitAddon();
      term.loadAddon(fitAddon);
      term.open(containerRef.current);

      xtermRef.current = term;
      fitRef.current = fitAddon;

      const safeFit = () => {
        if (disposed) return;
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => {
          try {
            if (!disposed && containerRef.current && containerRef.current.clientHeight > 40) {
              fitAddon.fit();
            }
          } catch {}
        });
      };

      safeFit();

      term.writeln(
        `\x1b[36m[NetworkStudio] Abriendo consola VT100 hacia ${target.deviceName} (${target.gns3Host}:${target.consolePort})...\x1b[0m`
      );
      term.focus();

      term.onData((data) => {
        sendRaw(data);
      });

      resizeObs = new ResizeObserver(() => {
        safeFit();
      });
      resizeObs.observe(containerRef.current);

      const url = `/api/gns3/console?port=${target.consolePort}&stream=1`;
      es = new EventSource(url);

      es.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          setConnected(!!msg.connected);
          if (msg.error) setError(msg.error);

          if (msg.type === "snapshot" && msg.raw) {
            sessionLogRef.current = stripAnsi(msg.raw);
            term.clear();
            term.write(msg.raw);
          } else if (msg.type === "delta" && msg.delta) {
            sessionLogRef.current += stripAnsi(msg.delta);
            term.write(msg.delta);
          }
        } catch {}
      };

      es.onerror = () => {
        setConnected(false);
      };
    };

    init();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (es) es.close();
      if (resizeObs) resizeObs.disconnect();
      if (xtermRef.current) {
        xtermRef.current.dispose();
        xtermRef.current = null;
      }
      fitRef.current = null;
    };
  }, [target, viewMode, reconnectTick]);

  useEffect(() => {
    if (minimized) return;
    const t1 = setTimeout(() => {
      try {
        fitRef.current?.fit();
      } catch {}
    }, 60);
    const t2 = setTimeout(() => {
      try {
        fitRef.current?.fit();
      } catch {}
    }, 220);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [maximized, minimized, showPasteBox, targets?.length]);

  useEffect(() => {
    if (!target) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    return () => {
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === "function") {
        previousFocusRef.current.focus();
      }
    };
  }, [target]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !showPasteBox && !minimized) {
        e.preventDefault();
        onClose();
      } else if (e.key === "Tab" && !minimized && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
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
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, showPasteBox, minimized]);

  if (!target) return null;

  const handleAction = async (action: "wake" | "clear" | "disconnect") => {
    try {
      await fetch("/api/gns3/console", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          port: target.consolePort,
          action,
        }),
      });
      if (action === "clear") {
        xtermRef.current?.clear();
      }
      if (action === "disconnect") {
        setConnected(false);
        xtermRef.current?.writeln("\r\n\x1b[33m[NetworkStudio] Sesión Telnet desconectada.\x1b[0m");
      }
      xtermRef.current?.focus();
    } catch {}
  };

  const handleReconnect = async () => {
    await handleAction("disconnect");
    setReconnectTick((n) => n + 1);
  };

  const handleBulkPaste = async () => {
    if (!pasteText.trim()) return;
    setPasting(true);
    try {
      const lines = pasteText.split(/\r?\n/).filter((l) => l.length > 0);
      await fetch("/api/gns3/console", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          port: target.consolePort,
          action: "paste_lines",
          data: lines,
        }),
      });
      setPasteText("");
      setShowPasteBox(false);
      xtermRef.current?.focus();
    } catch {
    } finally {
      setPasting(false);
    }
  };

  const copyTelnetCmd = async () => {
    const cmd = `telnet ${target.gns3Host} ${target.consolePort}`;
    const ok = await copyToClipboard(cmd);
    if (!ok) {
      notifyToast("No se pudo copiar el comando telnet", "error", 2200);
      return;
    }
    setCopied(true);
    notifyToast("Comando telnet copiado", "info", 1800);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleExportLog = () => {
    const content =
      sessionLogRef.current.trim() ||
      `[NetworkStudio] Sesión de ${target.deviceName} (${target.gns3Host}:${target.consolePort}) sin salida capturada todavía.\n`;
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${target.deviceName.replace(/[^a-zA-Z0-9_-]/g, "_")}-console.log`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      {/* Main Modal Overlay (stays mounted when minimized so Telnet stream & history stay live) */}
      <div
        className={`fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-2 sm:p-4 transition-opacity duration-200 ${
          minimized ? "opacity-0 pointer-events-none invisible" : "opacity-100"
        }`}
      >
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal={!minimized}
          aria-label={`Consola VT100 de ${target.deviceName}`}
          className={`flex flex-col rounded-2xl border border-slate-700/90 bg-[#04070d] shadow-2xl overflow-hidden transition-[opacity,transform] duration-200 ease-[var(--ease-out)] ${
            maximized ? "w-full h-full" : "w-full max-w-5xl h-[86dvh] max-h-[860px]"
          }`}
        >
          {/* Top Terminal Titlebar */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#0a101d] px-4 py-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-signal/35 bg-signal/10 text-signal">
                <TerminalIcon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-bold text-white">
                  <span>Consola VT100: {target.deviceName}</span>
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                    {target.template}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] ${
                      connected
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-amber-500/15 text-amber-300"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        connected ? "bg-emerald-400 animate-pulse" : "bg-amber-400"
                      }`}
                    />
                    {connected ? `Telnet :${target.consolePort}` : "Conectando..."}
                  </span>
                </div>
                <div className="font-mono text-[10px] text-slate-400 truncate">
                  {target.gns3Host}:{target.consolePort} · Emulación interactiva completa xterm.js
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {(target.webConsoleUrl || (target.consoleType || "").toLowerCase() === "vnc") && (
                <button
                  type="button"
                  onClick={() => setViewMode((m) => (m === "terminal" ? "webvnc" : "terminal"))}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] transition ${
                    viewMode === "webvnc"
                      ? "border-sky-400 bg-sky-500/20 text-sky-200 font-bold"
                      : "border-slate-800 bg-[#05080f] text-slate-300 hover:border-sky-400 hover:text-sky-200"
                  }`}
                  title="Alternar entre Consola Serial/VT100 y Vista Web/VNC integrada"
                >
                  <Monitor className="h-3 w-3" />
                  <span className="hidden sm:inline">{viewMode === "webvnc" ? "Modo VT100" : "Web / VNC"}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleExportLog}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-[#05080f] px-2.5 py-1.5 font-mono text-[11px] text-slate-300 hover:border-emerald-400 hover:text-emerald-300 transition"
                title="Descargar transcripción limpia de la sesión (.log)"
              >
                <Download className="h-3 w-3" />
                <span className="hidden md:inline">.log</span>
              </button>

              <button
                type="button"
                onClick={() => setShowPasteBox((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] transition ${
                  showPasteBox
                    ? "border-signal bg-signal text-ink-950 font-bold"
                    : "border-slate-800 bg-[#05080f] text-slate-300 hover:border-signal hover:text-signal"
                }`}
                title="Pegar bloque completo de comandos"
              >
                <ClipboardPaste className="h-3 w-3" />
                <span className="hidden sm:inline">Pegar Bloque</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  launchExternalConsole({
                    host: target.gns3Host,
                    port: target.consolePort,
                    consoleType: target.consoleType || "telnet",
                    nodeName: target.deviceName,
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-amber-300 hover:bg-amber-500/20 transition"
                title="Abrir en PuTTY / cliente externo"
              >
                <MonitorUp className="h-3 w-3" />
                <span className="hidden sm:inline">PuTTY / Externo</span>
              </button>

              <button
                type="button"
                onClick={copyTelnetCmd}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-[#05080f] px-2.5 py-1.5 font-mono text-[11px] text-slate-300 hover:border-signal hover:text-signal transition"
                title="Copiar comando telnet"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                <span className="hidden sm:inline">{copied ? "¡Copiado!" : `telnet :${target.consolePort}`}</span>
              </button>

              {target.webConsoleUrl && (
                <a
                  href={target.webConsoleUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-signal/35 bg-signal/10 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-signal hover:bg-signal/20 transition"
                  title="Abrir en GNS3 Web UI"
                >
                  <ExternalLink className="h-3 w-3" />
                  <span className="hidden md:inline">GNS3 Web</span>
                </a>
              )}

              <button
                type="button"
                onClick={handleReconnect}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-[#05080f] px-2.5 py-1.5 font-mono text-[11px] text-slate-300 hover:border-signal hover:text-signal transition"
                title="Reconectar sesión Telnet"
                aria-label="Reconectar consola"
              >
                <PlugZap className="h-3 w-3" />
                <span className="hidden md:inline">Reconectar</span>
              </button>

              {connected && (
                <button
                  type="button"
                  onClick={() => handleAction("disconnect")}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-[#05080f] px-2.5 py-1.5 font-mono text-[11px] text-rose-300 hover:border-rose-500/50 transition"
                  title="Desconectar socket Telnet"
                  aria-label="Desconectar consola"
                >
                  <Unplug className="h-3 w-3" />
                  <span className="hidden lg:inline">Desconectar</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setMinimized(true)}
                className="rounded-lg border border-slate-800 bg-[#05080f] p-1.5 text-slate-300 hover:border-signal hover:text-signal transition"
                title="Minimizar consola"
                aria-label="Minimizar consola"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setMaximized((m) => !m)}
                className="rounded-lg border border-slate-800 bg-[#05080f] p-1.5 text-slate-400 hover:text-white transition"
                title={maximized ? "Restaurar tamaño" : "Maximizar"}
                aria-label={maximized ? "Restaurar tamaño" : "Maximizar"}
              >
                {maximized ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              </button>

              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-800 bg-[#05080f] p-1.5 text-slate-400 hover:border-rose-500/50 hover:text-rose-300 transition"
                title="Cerrar ventana (Esc)"
                aria-label="Cerrar consola"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Multi-device switcher tabs */}
          {targets && targets.length > 1 && onSwitchTarget && (
            <div className="shrink-0 flex items-center gap-1 overflow-x-auto border-b border-slate-800/80 bg-[#060a14] px-3 py-1.5">
              <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-slate-400 shrink-0">
                Equipos:
              </span>
              {targets.map((t) => {
                const active = t.sessionKey === target.sessionKey;
                return (
                  <button
                    key={t.sessionKey}
                    type="button"
                    onClick={() => onSwitchTarget(t)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-[11px] transition shrink-0 ${
                      active
                        ? "border border-signal/50 bg-signal/15 font-bold text-signal"
                        : "border border-slate-800 bg-[#05080f] text-slate-400 hover:border-slate-700 hover:text-white"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        active ? "bg-signal animate-pulse" : "bg-emerald-400/70"
                      }`}
                    />
                    <span>{t.deviceName}</span>
                    <span className="text-[9px] text-slate-400">:{t.consolePort}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Quick Command Ribbon */}
          <div className="shrink-0 flex flex-wrap items-center gap-1.5 border-b border-slate-800/80 bg-[#070c16] px-4 py-2 font-mono text-[11px]">
            <button
              type="button"
              onClick={() => {
                sendRaw("\r\n");
                xtermRef.current?.focus();
              }}
              className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800/80 px-2 py-1 text-slate-200 hover:border-signal hover:text-signal transition"
            >
              <CornerDownLeft className="h-3 w-3" /> Enter
            </button>
            <button
              type="button"
              onClick={() => {
                sendRaw("\x03");
                xtermRef.current?.focus();
              }}
              className="rounded border border-slate-700 bg-slate-800/80 px-2 py-1 text-amber-300 hover:border-amber-400 transition"
            >
              Ctrl+C
            </button>
            <button
              type="button"
              onClick={() => {
                sendRaw("\x1a");
                xtermRef.current?.focus();
              }}
              className="rounded border border-slate-700 bg-slate-800/80 px-2 py-1 text-amber-300 hover:border-amber-400 transition"
            >
              Ctrl+Z
            </button>
            <button
              type="button"
              onClick={() => {
                sendRaw("\x1e");
                xtermRef.current?.focus();
              }}
              className="rounded border border-slate-700 bg-slate-800/80 px-2 py-1 text-amber-300 hover:border-amber-400 transition"
              title="Secuencia break Cisco IOS (Ctrl+Shift+6)"
            >
              Ctrl+^
            </button>
            <span className="h-4 w-px bg-slate-800 mx-0.5" />
            {getQuickCommands(target.template).map((qc) => (
              <button
                key={qc.label}
                type="button"
                onClick={() => {
                  sendRaw(qc.cmd);
                  xtermRef.current?.focus();
                }}
                className="rounded border border-slate-800 bg-[#05080f] px-2 py-1 text-signal/90 hover:border-signal transition"
              >
                {qc.label}
              </button>
            ))}
            <div className="ml-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleAction("wake")}
                className="inline-flex items-center gap-1 rounded border border-slate-800 bg-[#05080f] px-2 py-1 text-slate-400 hover:text-white transition"
                title="Despertar prompt"
              >
                <RefreshCw className="h-3 w-3" /> Prompt
              </button>
              <button
                type="button"
                onClick={() => handleAction("clear")}
                className="inline-flex items-center gap-1 rounded border border-slate-800 bg-[#05080f] px-2 py-1 text-slate-400 hover:text-rose-300 transition"
                title="Limpiar pantalla"
              >
                <Trash2 className="h-3 w-3" /> Limpiar
              </button>
            </div>
          </div>

          {/* Bulk Config Paste Drawer */}
          {showPasteBox && (
            <div className="shrink-0 border-b border-slate-800 bg-[#090f1d] p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-mono text-slate-300">
                <label htmlFor="console-bulk-paste">
                  Pegar bloque de comandos (se enviarán línea por línea de forma segura):
                </label>
                <button
                  type="button"
                  onClick={() => setShowPasteBox(false)}
                  aria-label="Cerrar panel de pegado de comandos"
                  className="text-slate-400 hover:text-white"
                >
                  Cerrar
                </button>
              </div>
              <textarea
                id="console-bulk-paste"
                rows={4}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={"enable\nconfigure terminal\nhostname R1\n..."}
                className="noc-textarea font-mono"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleBulkPaste}
                  disabled={pasting || !pasteText.trim()}
                  className="rounded-lg bg-signal px-4 py-1.5 text-xs font-bold text-ink-950 hover:bg-signal-dim disabled:opacity-50"
                >
                  {pasting ? "Enviando líneas..." : "Inyectar en Consola"}
                </button>
              </div>
            </div>
          )}

          {/* Embedded VNC / Web Console Frame OR xterm.js Canvas */}
          {viewMode === "webvnc" ? (
            <div className="flex-1 min-h-0 w-full flex flex-col bg-[#03050a] overflow-hidden">
              {target.webConsoleUrl && /^https?:\/\//i.test(target.webConsoleUrl) ? (
                <div className="flex-1 min-h-0 flex flex-col">
                  <div className="shrink-0 flex items-center justify-between gap-2 border-b border-slate-800/80 bg-[#08101e] px-4 py-2 text-[11px] font-mono text-slate-300">
                    <span>
                      Vista Integrada Web/VNC ({(target.consoleType || "web").toUpperCase()}) · {target.gns3Host}:{target.consolePort}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          launchExternalConsole({
                            host: target.gns3Host,
                            port: target.consolePort,
                            consoleType: target.consoleType || "vnc",
                            nodeName: target.deviceName,
                          })
                        }
                        className="rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-amber-300 hover:bg-amber-500/20"
                      >
                        Abrir VNC / Cliente Externo
                      </button>
                      <a
                        href={target.webConsoleUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded border border-signal/40 bg-signal/15 px-2 py-0.5 text-signal hover:bg-signal/25"
                      >
                        Nueva Pestaña ↗
                      </a>
                    </div>
                  </div>
                  <iframe
                    src={target.webConsoleUrl}
                    title={`Web Console ${target.deviceName}`}
                    sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                    className="flex-1 w-full h-full border-0 bg-black"
                    allow="clipboard-read; clipboard-write"
                  />
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4">
                  <Monitor className="h-10 w-10 text-sky-400" />
                  <div className="space-y-1 max-w-md">
                    <div className="font-mono text-sm font-bold text-white">
                      Consola Gráfica VNC en {target.gns3Host}:{target.consolePort}
                    </div>
                    <p className="text-xs text-slate-400">
                      Este nodo utiliza consola gráfica ({(target.consoleType || "vnc").toUpperCase()}). Puedes abrirlo con tu visor VNC configurado o cambiar a Modo VT100 si el equipo expone serial/telnet.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      launchExternalConsole({
                        host: target.gns3Host,
                        port: target.consolePort,
                        consoleType: target.consoleType || "vnc",
                        nodeName: target.deviceName,
                      })
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-signal px-5 py-2.5 text-xs font-bold text-ink-950 hover:bg-signal-dim transition"
                  >
                    <MonitorUp className="h-4 w-4" /> Lanzar Visor VNC Externo
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div
              onClick={() => xtermRef.current?.focus()}
              className="relative flex-1 min-h-0 w-full bg-[#03050a] p-2.5 overflow-hidden"
            >
              <div ref={containerRef} className="h-full w-full overflow-hidden" />
            </div>
          )}

          {error && (
            <div className="shrink-0 border-t border-rose-500/30 bg-rose-950/30 px-4 py-1.5 font-mono text-[11px] text-rose-300">
              Error Telnet: {error}
            </div>
          )}

          {/* Boot / Usage Hint */}
          <div className="shrink-0 border-t border-slate-800/70 bg-[#05080f] px-4 py-1.5 font-mono text-[10px] text-slate-400 flex items-center justify-between">
            <span>
              Haz clic en la terminal y escribe directamente. Imágenes QEMU (IOSv / FortiGate) tardan ~20–40s en su primer arranque.
            </span>
            <span className="hidden sm:inline">Esc para cerrar · Minimizar mantiene sesión activa</span>
          </div>
        </div>
      </div>

      {/* Minimized Floating Dock Pill */}
      {minimized && (
        <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2.5 rounded-2xl border border-signal/50 bg-[#0a101d]/95 px-3.5 py-2.5 shadow-2xl backdrop-blur-md">
          <button
            type="button"
            onClick={() => setMinimized(false)}
            className="flex items-center gap-2.5 text-left group"
            title="Restaurar consola"
          >
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                connected ? "bg-emerald-400 animate-pulse" : "bg-amber-400"
              }`}
            />
            <div>
              <div className="font-mono text-xs font-bold text-white group-hover:text-signal transition">
                Consola: {target.deviceName}
              </div>
              <div className="font-mono text-[10px] text-slate-400">
                {target.gns3Host}:{target.consolePort}
                {targets && targets.length > 1 ? ` · ${targets.length} equipos` : ""}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setMinimized(false)}
            className="rounded-lg border border-signal/40 bg-signal/15 px-2.5 py-1 font-mono text-[11px] font-bold text-signal hover:bg-signal hover:text-ink-950 transition"
          >
            Restaurar
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-rose-300 transition"
            title="Cerrar consola"
            aria-label="Cerrar consola"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </>
  );
}

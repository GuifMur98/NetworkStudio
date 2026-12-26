"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Cpu,
  Terminal,
  ExternalLink,
  Copy,
  Check,
  Play,
  Square,
  RotateCcw,
  Network,
  Activity,
  Download,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { LabDevice, LabLink, LabAddressing } from "@/lib/content";
import { launchExternalConsole } from "@/lib/external-console";
import { copyToClipboard } from "@/lib/clipboard";
import { notifyToast } from "@/lib/toast";
import { classifyDeviceKind, NetworkNodeGlyph } from "@/components/NetworkNodeGlyph";

export interface ActiveDeviceInfo {
  nodeId?: string;
  status: string;
  consolePort?: number;
  telnetUrl?: string | null;
  webConsoleUrl?: string;
}

export interface ActiveLinkInfo {
  linkId: string;
  a: string;
  aPort: number;
  b: string;
  bPort: number;
  capturing?: boolean;
}

interface TopologyViewerProps {
  devices: LabDevice[];
  links: LabLink[];
  addressing?: LabAddressing[];
  activeDevices?: Record<string, ActiveDeviceInfo>;
  activeLinks?: ActiveLinkInfo[];
  gns3Host?: string;
  onSelectDevice?: (deviceName: string) => void;
  onOpenConsole?: (deviceName: string) => void;
  onNodeAction?: (deviceName: string, action: "start" | "stop" | "reload") => void;
  onStartCapture?: (linkId: string, label: string) => void;
  onStopCapture?: (linkId: string) => void;
  onOpenCapture?: (linkId: string, label: string, capturing: boolean) => void;
  onStartLab?: () => void;
}

export function TopologyViewer({
  devices,
  links,
  addressing = [],
  activeDevices = {},
  activeLinks = [],
  gns3Host = "localhost",
  onSelectDevice,
  onOpenConsole,
  onNodeAction,
  onStartCapture,
  onStopCapture,
  onOpenCapture,
  onStartLab,
}: TopologyViewerProps) {
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    deviceName: string;
    x: number;
    y: number;
  } | null>(null);
  const [linkMenu, setLinkMenu] = useState<{
    linkId: string;
    label: string;
    capturing: boolean;
    x: number;
    y: number;
  } | null>(null);
  const [copiedTelnet, setCopiedTelnet] = useState(false);
  const [showAddressing, setShowAddressing] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const closeMenu = () => {
      setContextMenu(null);
      setLinkMenu(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setContextMenu(null);
        setLinkMenu(null);
      }
    };
    window.addEventListener("click", closeMenu);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("click", closeMenu);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  // Calcular viewBox bounds con margen
  const minX = Math.min(...devices.map((d) => d.x), -200) - 90;
  const maxX = Math.max(...devices.map((d) => d.x), 200) + 90;
  const minY = Math.min(...devices.map((d) => d.y), -160) - 70;
  const maxY = Math.max(...devices.map((d) => d.y), 160) + 80;

  const width = Math.max(640, maxX - minX);
  const height = Math.max(360, maxY - minY);

  const vbW = width / zoom;
  const vbH = height / zoom;
  const vbX = minX + (width - vbW) / 2 - pan.x;
  const vbY = minY + (height - vbH) / 2 - pan.y;

  // Mapear direcciones IP por dispositivo
  const ipByDevice: Record<string, string[]> = {};
  for (const addr of addressing) {
    if (!ipByDevice[addr.device]) ipByDevice[addr.device] = [];
    ipByDevice[addr.device].push(`${addr.interface}: ${addr.ip}`);
  }

  const getNodeColor = (template: string) => {
    const t = template.toLowerCase();
    if (t.includes("l3") || t.includes("router")) return "#38f0c8";
    if (t.includes("l2") || t.includes("switch")) return "#60a5fa";
    if (t.includes("asa") || t.includes("fortigate")) return "#f87171";
    return "#a78bfa";
  };

  const deviceMap: Record<string, LabDevice> = {};
  devices.forEach((d) => {
    deviceMap[d.name] = d;
  });

  const handleNodeContextMenu = (e: React.MouseEvent, deviceName: string) => {
    e.preventDefault();
    e.stopPropagation();
    setLinkMenu(null);
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const rawX = e.clientX - rect.left;
    const rawY = e.clientY - rect.top;
    // Clamp so menu never overflows right/bottom edges
    const clampedX = Math.min(rawX, Math.max(12, rect.width - 265));
    const clampedY = Math.min(rawY, Math.max(12, rect.height - 270));
    setContextMenu({ deviceName, x: clampedX, y: clampedY });
  };

  const handleLinkContextMenu = (
    e: React.MouseEvent,
    liveLink: ActiveLinkInfo | undefined,
    label: string
  ) => {
    if (!liveLink) return;
    e.preventDefault();
    e.stopPropagation();
    setContextMenu(null);
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const rawX = e.clientX - rect.left;
    const rawY = e.clientY - rect.top;
    const clampedX = Math.min(rawX, Math.max(12, rect.width - 260));
    const clampedY = Math.min(rawY, Math.max(12, rect.height - 170));
    setLinkMenu({
      linkId: liveLink.linkId,
      label,
      capturing: !!liveLink.capturing,
      x: clampedX,
      y: clampedY,
    });
  };

  const handleNodeDoubleClick = (e: React.MouseEvent, deviceName: string) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu(null);
    setLinkMenu(null);
    onOpenConsole?.(deviceName);
  };

  const menuDevice = contextMenu ? deviceMap[contextMenu.deviceName] : null;
  const menuLive = contextMenu ? activeDevices[contextMenu.deviceName] : undefined;
  const menuIps = contextMenu ? ipByDevice[contextMenu.deviceName] || [] : [];

  return (
    <div
      ref={containerRef}
      className="relative overflow-hidden rounded-2xl border border-slate-800/90 bg-[#04070d] shadow-inner"
      onContextMenu={(e) => {
        if (contextMenu || linkMenu) {
          e.preventDefault();
          setContextMenu(null);
          setLinkMenu(null);
        }
      }}
    >
      {/* Top telemetry bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 bg-[#0a101d] px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2">
          <Cpu className="h-4 w-4 text-signal" />
          <span className="font-display font-semibold text-slate-100">
            Topología Interactiva GNS3
          </span>
          <span className="text-slate-600">|</span>
          <span className="text-slate-400 font-mono text-[11px]">
            {devices.length} nodos · {links.length} enlaces
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-slate-400">
          <span className="hidden md:inline rounded border border-signal/25 bg-signal/5 px-2 py-0.5 text-[10px] text-signal">
            Doble clic: Abrir Consola • Clic derecho: Opciones
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-signal" /> Router L3
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-blue-400" /> Switch L2
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-rose-400" /> Firewall
          </span>
          <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#05080f] p-0.5 ml-1">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.15).toFixed(2)))}
              className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white transition"
              title="Alejar topología"
              aria-label="Alejar topología"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              className="rounded px-1.5 py-0.5 text-[10px] text-slate-300 hover:bg-slate-800 hover:text-signal transition"
              title="Restablecer zoom y encuadre"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.2, +(z + 0.15).toFixed(2)))}
              className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white transition"
              title="Acercar topología"
              aria-label="Acercar topología"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* SVG Canvas */}
      <div className="relative flex items-center justify-center p-4">
        <svg
          ref={svgRef}
          viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
          className="h-auto w-full max-h-[480px] select-none cursor-grab active:cursor-grabbing"
          onPointerDown={(e) => {
            if (e.target === svgRef.current || (e.target as Element).getAttribute("data-bg") === "1") {
              dragRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
            }
          }}
          onPointerMove={(e) => {
            if (!dragRef.current || !svgRef.current) return;
            const rect = svgRef.current.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const dx = ((e.clientX - dragRef.current.x) / rect.width) * vbW;
            const dy = ((e.clientY - dragRef.current.y) / rect.height) * vbH;
            setPan({ x: dragRef.current.panX + dx, y: dragRef.current.panY + dy });
          }}
          onPointerUp={() => {
            dragRef.current = null;
          }}
          onPointerLeave={() => {
            dragRef.current = null;
          }}
        >
          <defs>
            <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse">
              <path
                d="M 30 0 L 0 0 0 30"
                fill="none"
                stroke="rgba(148,163,184,0.06)"
                strokeWidth="1"
              />
            </pattern>
            <filter id="neon-glow" x="-25%" y="-25%" width="150%" height="150%">
              <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#38f0c8" floodOpacity="0.45" />
            </filter>
          </defs>

          {/* Grid background */}
          <rect
            data-bg="1"
            x={minX - width}
            y={minY - height}
            width={width * 3}
            height={height * 3}
            fill="url(#grid)"
          />

          {/* Enlaces (Links) */}
          {links.map((link, idx) => {
            const devA = deviceMap[link.a];
            const devB = deviceMap[link.b];
            if (!devA || !devB) return null;

            const isHovered = hoveredNode === link.a || hoveredNode === link.b;
            const liveA = activeDevices[link.a]?.status === "started";
            const liveB = activeDevices[link.b]?.status === "started";
            const linkUp = liveA && liveB;

            const liveLink = activeLinks.find(
              (lk) =>
                (lk.a === link.a && lk.aPort === link.aPort && lk.b === link.b && lk.bPort === link.bPort) ||
                (lk.a === link.b && lk.aPort === link.bPort && lk.b === link.a && lk.bPort === link.aPort)
            );
            const isCapturing = !!liveLink?.capturing;
            const linkLabel = `${link.a} (p${link.aPort}) ↔ ${link.b} (p${link.bPort})`;

            return (
              <g
                key={`link-${idx}`}
                className={liveLink ? "cursor-pointer" : undefined}
                onContextMenu={(e) => handleLinkContextMenu(e, liveLink, linkLabel)}
                onClick={(e) => {
                  if (isCapturing && liveLink && onOpenCapture) {
                    e.stopPropagation();
                    onOpenCapture(liveLink.linkId, linkLabel, true);
                  }
                }}
              >
                {/* Invisible wider hit target for easy right-click */}
                <line
                  x1={devA.x}
                  y1={devA.y}
                  x2={devB.x}
                  y2={devB.y}
                  stroke="transparent"
                  strokeWidth={14}
                />
                <line
                  x1={devA.x}
                  y1={devA.y}
                  x2={devB.x}
                  y2={devB.y}
                  stroke={isCapturing ? "#f43f5e" : isHovered ? "#38f0c8" : linkUp ? "#1e4e4a" : "#334155"}
                  strokeWidth={isCapturing ? 3.2 : isHovered ? 3 : 2}
                  strokeDasharray={isCapturing ? "6 4" : undefined}
                  className="transition-[stroke,stroke-width] duration-150"
                />

                {isCapturing && (
                  <g transform={`translate(${(devA.x + devB.x) / 2}, ${(devA.y + devB.y) / 2})`}>
                    <circle r="7" fill="#4c0519" stroke="#f43f5e" strokeWidth="1.5" />
                    <circle r="3" fill="#fb7185" className="animate-pulse" />
                  </g>
                )}

                {/* Badge de puerto A */}
                <circle
                  cx={devA.x + (devB.x - devA.x) * 0.24}
                  cy={devA.y + (devB.y - devA.y) * 0.24}
                  r="8"
                  fill="#0a101d"
                  stroke={linkUp ? "#10b981" : "#475569"}
                  strokeWidth="1.2"
                />
                <text
                  x={devA.x + (devB.x - devA.x) * 0.24}
                  y={devA.y + (devB.y - devA.y) * 0.24 + 3}
                  textAnchor="middle"
                  fill="#cbd5e1"
                  fontSize="8"
                  fontFamily="monospace"
                >
                  {link.aPort}
                </text>

                {/* Badge de puerto B */}
                <circle
                  cx={devB.x + (devA.x - devB.x) * 0.24}
                  cy={devB.y + (devA.y - devB.y) * 0.24}
                  r="8"
                  fill="#0a101d"
                  stroke={linkUp ? "#10b981" : "#475569"}
                  strokeWidth="1.2"
                />
                <text
                  x={devB.x + (devA.x - devB.x) * 0.24}
                  y={devB.y + (devA.y - devB.y) * 0.24 + 3}
                  textAnchor="middle"
                  fill="#cbd5e1"
                  fontSize="8"
                  fontFamily="monospace"
                >
                  {link.bPort}
                </text>
              </g>
            );
          })}

          {/* Nodos (Dispositivos) */}
          {devices.map((dev) => {
            const isHovered = hoveredNode === dev.name;
            const liveState = activeDevices[dev.name];
            const isRunning = liveState && liveState.status === "started";
            const color = getNodeColor(dev.template);
            const devIps = ipByDevice[dev.name] || [];

            return (
              <g
                key={dev.name}
                transform={`translate(${dev.x}, ${dev.y})`}
                role="button"
                tabIndex={0}
                aria-label={`Dispositivo ${dev.name} (${dev.template})`}
                className="cursor-pointer focus:outline-none"
                onMouseEnter={() => setHoveredNode(dev.name)}
                onMouseLeave={() => setHoveredNode(null)}
                onClick={() => onSelectDevice?.(dev.name)}
                onDoubleClick={(e) => handleNodeDoubleClick(e, dev.name)}
                onContextMenu={(e) => handleNodeContextMenu(e, dev.name)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onOpenConsole?.(dev.name);
                  }
                }}
              >
                {isHovered && (
                  <rect
                    x="-50"
                    y="-38"
                    width="100"
                    height="76"
                    rx="13"
                    fill="none"
                    stroke={color}
                    strokeWidth="2"
                    filter="url(#neon-glow)"
                  />
                )}

                <rect
                  x="-48"
                  y="-40"
                  width="96"
                  height="80"
                  rx="12"
                  fill="#0b1220"
                  stroke={isHovered ? color : isRunning ? `${color}88` : "#1e293b"}
                  strokeWidth="2"
                />

                <rect x="-48" y="-40" width="96" height="3.5" rx="2" fill={color} />

                {/* Estado LED GNS3 */}
                <circle
                  cx="36"
                  cy="-27"
                  r="3.8"
                  fill={isRunning ? "#34d399" : liveState ? "#f43f5e" : "#64748b"}
                  className={isRunning ? "animate-pulse" : ""}
                />

                <NetworkNodeGlyph
                  kind={classifyDeviceKind(`${dev.template} ${dev.name}`)}
                  color={color}
                  x={0}
                  y={-14}
                  scale={0.9}
                />

                <text
                  x="0"
                  y="9"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="11.5"
                  fontWeight="bold"
                  fontFamily="sans-serif"
                >
                  {dev.name}
                </text>

                <text
                  x="0"
                  y="21"
                  textAnchor="middle"
                  fill="#94a3b8"
                  fontSize="8.2"
                  fontFamily="monospace"
                >
                  {dev.template}
                </text>

                {liveState?.consolePort ? (
                  <text
                    x="0"
                    y="33"
                    textAnchor="middle"
                    fill="#38f0c8"
                    fontSize="8"
                    fontFamily="monospace"
                    fontWeight="600"
                  >
                    :{liveState.consolePort} • CLI
                  </text>
                ) : devIps.length > 0 ? (
                  <text
                    x="0"
                    y="33"
                    textAnchor="middle"
                    fill={color}
                    fontSize="8.5"
                    fontFamily="monospace"
                  >
                    {devIps[0].split(": ")[1]}
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Context Menu Flotante Estilo GNS3 (Clic Derecho) */}
      {contextMenu && menuDevice && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{ left: contextMenu.x, top: contextMenu.y }}
          className="ns-popover-surface absolute z-40 w-64 rounded-xl border border-slate-700 bg-[#0a101d]/95 shadow-2xl backdrop-blur-md overflow-hidden text-xs"
        >
          {/* Header del nodo */}
          <div className="flex items-center justify-between border-b border-slate-800 bg-[#060911] px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  menuLive?.status === "started"
                    ? "bg-emerald-400 animate-pulse"
                    : menuLive
                    ? "bg-rose-400"
                    : "bg-slate-500"
                }`}
              />
              <span className="font-mono font-bold text-white">{menuDevice.name}</span>
              <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                {menuDevice.template}
              </span>
            </div>
            {menuLive?.consolePort && (
              <span className="font-mono text-[10px] text-signal">:{menuLive.consolePort}</span>
            )}
          </div>

          {/* Opciones principales */}
          <div className="p-1.5 space-y-0.5">
            {menuLive?.consolePort && menuLive.status === "started" ? (
              <>
                <button
                  onClick={() => {
                    onOpenConsole?.(menuDevice.name);
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left font-semibold text-signal hover:bg-signal/15 transition"
                >
                  <Terminal className="h-3.5 w-3.5" />
                  <span>Abrir Consola CLI (Aquí)</span>
                </button>

                {menuLive.webConsoleUrl && (
                  <a
                    href={menuLive.webConsoleUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => setContextMenu(null)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-slate-200 hover:bg-slate-800/70 hover:text-white transition"
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                    <span>Abrir en GNS3 Web UI</span>
                  </a>
                )}

                {menuLive.telnetUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      launchExternalConsole({
                        host: gns3Host,
                        port: menuLive.consolePort!,
                        nodeName: menuDevice.name,
                      });
                      setContextMenu(null);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-slate-200 hover:bg-slate-800/70 hover:text-white transition"
                  >
                    <Terminal className="h-3.5 w-3.5 text-amber-400" />
                    <span>Lanzar Consola Externa (PuTTY)</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={async () => {
                    const ok = await copyToClipboard(`telnet ${gns3Host} ${menuLive.consolePort}`);
                    if (!ok) {
                      notifyToast("No se pudo copiar el comando", "error", 2200);
                      return;
                    }
                    setCopiedTelnet(true);
                    notifyToast("Comando telnet copiado", "info", 1800);
                    setTimeout(() => setCopiedTelnet(false), 1500);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-slate-300 hover:bg-slate-800/70 transition"
                >
                  {copiedTelnet ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-slate-400" />
                  )}
                  <span>
                    {copiedTelnet
                      ? "¡Comando copiado!"
                      : `Copiar: telnet ${gns3Host} ${menuLive.consolePort}`}
                  </span>
                </button>
              </>
            ) : (
              <button
                onClick={() => {
                  if (menuLive && onNodeAction) {
                    onNodeAction(menuDevice.name, "start");
                  } else {
                    onStartLab?.();
                  }
                  setContextMenu(null);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left font-semibold text-emerald-300 hover:bg-emerald-500/15 transition"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>
                  {menuLive ? "Encender este Nodo en GNS3" : "Iniciar Laboratorio para Consola"}
                </span>
              </button>
            )}

            {/* Controles de energía del nodo en GNS3 */}
            {menuLive && onNodeAction && (
              <>
                <div className="my-1 border-t border-slate-800" />
                {menuLive.status !== "started" ? (
                  <button
                    onClick={() => {
                      onNodeAction(menuDevice.name, "start");
                      setContextMenu(null);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-emerald-300 hover:bg-emerald-500/10 transition"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>Iniciar Nodo</span>
                  </button>
                ) : (
                  <>
                    <button
                      onClick={() => {
                        onNodeAction(menuDevice.name, "reload");
                        setContextMenu(null);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-amber-300 hover:bg-amber-500/10 transition"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reiniciar Nodo (Reload)</span>
                    </button>
                    <button
                      onClick={() => {
                        onNodeAction(menuDevice.name, "stop");
                        setContextMenu(null);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-rose-300 hover:bg-rose-500/10 transition"
                    >
                      <Square className="h-3.5 w-3.5" />
                      <span>Apagar Nodo</span>
                    </button>
                  </>
                )}
              </>
            )}

            {/* Direccionamiento rápido del nodo */}
            {menuIps.length > 0 && (
              <>
                <div className="my-1 border-t border-slate-800" />
                <button
                  onClick={() => {
                    setShowAddressing(true);
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-slate-300 hover:bg-slate-800/70 transition"
                >
                  <Network className="h-3.5 w-3.5 text-signal" />
                  <span>Ver IPs ({menuIps.length} interfaces)</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Context Menu Flotante para Enlaces (Wireshark / PCAP) */}
      {linkMenu && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{ left: linkMenu.x, top: linkMenu.y }}
          className="ns-popover-surface absolute z-40 w-64 rounded-xl border border-slate-700 bg-[#0a101d]/95 shadow-2xl backdrop-blur-md overflow-hidden text-xs"
        >
          <div className="flex items-center justify-between border-b border-slate-800 bg-[#060911] px-3.5 py-2.5">
            <div className="flex items-center gap-2 truncate">
              <span
                className={`h-2 w-2 rounded-full shrink-0 ${
                  linkMenu.capturing ? "bg-rose-500 animate-pulse" : "bg-slate-500"
                }`}
              />
              <span className="font-mono font-bold text-white truncate">{linkMenu.label}</span>
            </div>
          </div>

          <div className="p-1.5 space-y-0.5">
            {!linkMenu.capturing ? (
              <button
                onClick={() => {
                  onStartCapture?.(linkMenu.linkId, linkMenu.label);
                  setLinkMenu(null);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left font-semibold text-rose-300 hover:bg-rose-500/15 transition"
              >
                <Activity className="h-3.5 w-3.5" />
                <span>Iniciar Captura Wireshark</span>
              </button>
            ) : (
              <>
                <button
                  onClick={() => {
                    onOpenCapture?.(linkMenu.linkId, linkMenu.label, true);
                    setLinkMenu(null);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left font-semibold text-signal hover:bg-signal/15 transition"
                >
                  <Activity className="h-3.5 w-3.5" />
                  <span>Abrir Inspector de Paquetes</span>
                </button>
                <button
                  onClick={() => {
                    onStopCapture?.(linkMenu.linkId);
                    setLinkMenu(null);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-rose-300 hover:bg-rose-500/15 transition"
                >
                  <Square className="h-3.5 w-3.5" />
                  <span>Detener Captura</span>
                </button>
              </>
            )}

            <button
              onClick={() => {
                onOpenCapture?.(linkMenu.linkId, linkMenu.label, linkMenu.capturing);
                setLinkMenu(null);
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-slate-300 hover:bg-slate-800/70 transition"
            >
              <Download className="h-3.5 w-3.5 text-slate-400" />
              <span>Inspeccionar / Descargar .pcap</span>
            </button>
          </div>
        </div>
      )}

      {/* Addressing table footer preview */}
      {addressing.length > 0 && (
        <div className="border-t border-slate-800/90 bg-[#0a101d] p-3">
          <details className="group" open={showAddressing}>
            <summary
              onClick={(e) => {
                e.preventDefault();
                setShowAddressing((s) => !s);
              }}
              className="flex cursor-pointer items-center justify-between text-xs font-semibold text-slate-300 hover:text-signal"
            >
              <span>Tabla de Direccionamiento IP del Laboratorio ({addressing.length} interfaces)</span>
              <span className="text-[11px] text-slate-500 group-open:rotate-180 transition">▼</span>
            </summary>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead>
                  <tr className="border-b border-slate-800 font-mono text-[11px] text-slate-400">
                    <th className="py-1.5 px-2">Dispositivo</th>
                    <th className="py-1.5 px-2">Interfaz</th>
                    <th className="py-1.5 px-2">Dirección IP / Máscara</th>
                    <th className="py-1.5 px-2">Gateway</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
                  {addressing.map((a, i) => (
                    <tr key={i} className="hover:bg-slate-800/40">
                      <td className="py-1.5 px-2 font-bold text-white">{a.device}</td>
                      <td className="py-1.5 px-2 text-signal">{a.interface}</td>
                      <td className="py-1.5 px-2 text-slate-200">{a.ip}</td>
                      <td className="py-1.5 px-2 text-slate-400">{a.gateway || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </div>
      )}
    </div>
  );
}

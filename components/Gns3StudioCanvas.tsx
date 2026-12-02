"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  Cable,
  Check,
  Copy,
  Download,
  ExternalLink,
  Maximize2,
  MonitorUp,
  MousePointer,
  Pause,
  Play,
  RotateCcw,
  Settings2,
  Square,
  StickyNote,
  Terminal,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { MappedNodePort } from "@/lib/gns3-catalog";
import { launchExternalConsole } from "@/lib/external-console";

export interface StudioNode {
  nodeId: string;
  name: string;
  status: "started" | "stopped" | "suspended";
  nodeType: string;
  category?: string;
  x: number;
  y: number;
  consolePort?: number;
  consoleType?: string;
  consoleAutoStart?: boolean;
  ram?: number;
  adapters?: number;
  diskImage?: string;
  properties?: Record<string, any>;
  customAdapters?: any[];
  telnetUrl?: string | null;
  webConsoleUrl?: string;
  ports: MappedNodePort[];
}

export interface StudioLink {
  linkId: string;
  a: string;
  aNodeId: string;
  aPort: number;
  aPortLabel: string;
  b: string;
  bNodeId: string;
  bPort: number;
  bPortLabel: string;
  capturing?: boolean;
}

export interface StudioDrawing {
  drawingId: string;
  x: number;
  y: number;
  text: string;
  svg?: string;
}

export type CanvasToolMode = "select" | "connect" | "note";

interface Props {
  nodes: StudioNode[];
  links: StudioLink[];
  drawings: StudioDrawing[];
  toolMode: CanvasToolMode;
  snapToGrid: boolean;
  showInterfaceLabels: boolean;
  selectedNodeId: string | null;
  selectedLinkId: string | null;
  gns3Host: string;
  onSelectNode: (nodeId: string | null) => void;
  onSelectLink: (linkId: string | null) => void;
  onMoveNode: (nodeId: string, x: number, y: number) => void;
  onDropTemplate: (templateId: string, x: number, y: number) => void;
  onConnectPorts: (
    aNode: StudioNode,
    aPort: MappedNodePort,
    bNode: StudioNode,
    bPort: MappedNodePort
  ) => void;
  onAddNote: (text: string, x: number, y: number) => void;
  onDeleteDrawing: (drawingId: string) => void;
  onOpenConsole: (node: StudioNode) => void;
  onConfigureNode?: (node: StudioNode) => void;
  onNodeAction: (
    node: StudioNode,
    action: "start" | "stop" | "reload" | "suspend" | "delete"
  ) => void;
  onLinkAction: (
    link: StudioLink,
    action: "start_capture" | "stop_capture" | "open_capture" | "delete"
  ) => void;
}

function getNodeVisualMeta(node: StudioNode) {
  const t = `${node.nodeType} ${node.category || ""} ${node.name}`.toLowerCase();
  if (t.includes("forti") || t.includes("asa") || t.includes("firewall") || t.includes("pfsense")) {
    return { color: "#f87171", badge: "FW", shape: "rect" as const };
  }
  if (t.includes("switch") || t.includes("hub") || t.includes("l2") || t.includes("cat9") || t.includes("nexus")) {
    return { color: "#60a5fa", badge: "SW", shape: "rect" as const };
  }
  if (t.includes("cloud") || t.includes("nat")) {
    return { color: "#34d399", badge: t.includes("nat") ? "NAT" : "CLD", shape: "cloud" as const };
  }
  if (t.includes("router") || t.includes("vios-l3") || t.includes("csr") || t.includes("c8000") || t.includes("r")) {
    if (node.nodeType === "qemu" && !t.includes("linux") && !t.includes("noble") && !t.includes("win") && !t.includes("alpine")) {
      return { color: "#38f0c8", badge: "RTR", shape: "circle" as const };
    }
  }
  if (node.category === "router") {
    return { color: "#38f0c8", badge: "RTR", shape: "circle" as const };
  }
  return { color: "#a78bfa", badge: node.nodeType === "vpcs" ? "PC" : "VM", shape: "rect" as const };
}

export function Gns3StudioCanvas({
  nodes,
  links,
  drawings,
  toolMode,
  snapToGrid,
  showInterfaceLabels,
  selectedNodeId,
  selectedLinkId,
  gns3Host,
  onSelectNode,
  onSelectLink,
  onMoveNode,
  onDropTemplate,
  onConnectPorts,
  onAddNote,
  onDeleteDrawing,
  onOpenConsole,
  onConfigureNode,
  onNodeAction,
  onLinkAction,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [copiedTelnet, setCopiedTelnet] = useState(false);

  // Panning state
  const panDragRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  // Node dragging state
  const [draggingNode, setDraggingNode] = useState<{
    nodeId: string;
    startSvgX: number;
    startSvgY: number;
    origX: number;
    origY: number;
    currX: number;
    currY: number;
    moved: boolean;
  } | null>(null);

  // Interactive cable wiring state
  const [portPicker, setPortPicker] = useState<{
    node: StudioNode;
    screenX: number;
    screenY: number;
  } | null>(null);
  const [pendingCable, setPendingCable] = useState<{
    sourceNode: StudioNode;
    sourcePort: MappedNodePort;
  } | null>(null);
  const [cursorSvg, setCursorSvg] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Note creation prompt
  const [noteInput, setNoteInput] = useState<{
    svgX: number;
    svgY: number;
    screenX: number;
    screenY: number;
    text: string;
  } | null>(null);

  // Context menus
  const [nodeMenu, setNodeMenu] = useState<{ nodeId: string; x: number; y: number } | null>(null);
  const [linkMenu, setLinkMenu] = useState<{ linkId: string; x: number; y: number } | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPortPicker(null);
        setPendingCable(null);
        setNodeMenu(null);
        setLinkMenu(null);
        setNoteInput(null);
      }
    };
    const closeAllMenus = () => {
      setNodeMenu(null);
      setLinkMenu(null);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("click", closeAllMenus);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("click", closeAllMenus);
    };
  }, []);

  // Reset cable wiring when switching out of connect mode
  useEffect(() => {
    if (toolMode !== "connect") {
      setPortPicker(null);
      setPendingCable(null);
    }
    if (toolMode !== "note") {
      setNoteInput(null);
    }
  }, [toolMode]);

  const bounds = useMemo(() => {
    if (nodes.length === 0) {
      return { minX: -480, maxX: 480, minY: -280, maxY: 280, width: 960, height: 560 };
    }
    const minX = Math.min(...nodes.map((n) => n.x), -260) - 140;
    const maxX = Math.max(...nodes.map((n) => n.x), 260) + 140;
    const minY = Math.min(...nodes.map((n) => n.y), -180) - 110;
    const maxY = Math.max(...nodes.map((n) => n.y), 180) + 110;
    return {
      minX,
      maxX,
      minY,
      maxY,
      width: Math.max(820, maxX - minX),
      height: Math.max(460, maxY - minY),
    };
  }, [nodes]);

  const vbW = bounds.width / zoom;
  const vbH = bounds.height / zoom;
  const vbX = bounds.minX + (bounds.width - vbW) / 2 - pan.x;
  const vbY = bounds.minY + (bounds.height - vbH) / 2 - pan.y;

  const clientToSvg = (clientX: number, clientY: number): { x: number; y: number } => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: 0, y: 0 };
    const sx = vbX + ((clientX - rect.left) / rect.width) * vbW;
    const sy = vbY + ((clientY - rect.top) / rect.height) * vbH;
    return { x: sx, y: sy };
  };

  const snapCoord = (v: number) => (snapToGrid ? Math.round(v / 20) * 20 : Math.round(v));

  const getRelativePopupCoords = (clientX: number, clientY: number, menuW = 240, menuH = 260) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return { x: 20, y: 20 };
    return {
      x: Math.max(8, Math.min(clientX - rect.left, rect.width - menuW)),
      y: Math.max(8, Math.min(clientY - rect.top, rect.height - menuH)),
    };
  };

  const effectiveNodePos = (n: StudioNode) => {
    if (draggingNode && draggingNode.nodeId === n.nodeId) {
      return { x: draggingNode.currX, y: draggingNode.currY };
    }
    return { x: n.x, y: n.y };
  };

  const nodeMap = useMemo(() => {
    const m = new Map<string, StudioNode>();
    nodes.forEach((n) => m.set(n.nodeId, n));
    return m;
  }, [nodes]);

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const isBg = e.target === svgRef.current || (e.target as Element).getAttribute("data-bg") === "1";
    if (!isBg) return;

    setNodeMenu(null);
    setLinkMenu(null);
    setPortPicker(null);

    if (toolMode === "note") {
      const pt = clientToSvg(e.clientX, e.clientY);
      const pop = getRelativePopupCoords(e.clientX, e.clientY, 260, 110);
      setNoteInput({
        svgX: snapCoord(pt.x),
        svgY: snapCoord(pt.y),
        screenX: pop.x,
        screenY: pop.y,
        text: "",
      });
      return;
    }

    onSelectNode(null);
    onSelectLink(null);
    panDragRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (pendingCable) {
      setCursorSvg(clientToSvg(e.clientX, e.clientY));
    }

    if (draggingNode) {
      const pt = clientToSvg(e.clientX, e.clientY);
      const dx = pt.x - draggingNode.startSvgX;
      const dy = pt.y - draggingNode.startSvgY;
      const nextX = snapCoord(draggingNode.origX + dx);
      const nextY = snapCoord(draggingNode.origY + dy);
      setDraggingNode((prev) =>
        prev
          ? {
              ...prev,
              currX: nextX,
              currY: nextY,
              moved: prev.moved || Math.abs(dx) > 3 || Math.abs(dy) > 3,
            }
          : null
      );
      return;
    }

    if (panDragRef.current && svgRef.current) {
      const rect = svgRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dx = ((e.clientX - panDragRef.current.x) / rect.width) * vbW;
      const dy = ((e.clientY - panDragRef.current.y) / rect.height) * vbH;
      setPan({ x: panDragRef.current.panX + dx, y: panDragRef.current.panY + dy });
    }
  };

  const handleSvgPointerUp = () => {
    panDragRef.current = null;
    if (draggingNode) {
      const { nodeId, currX, currY, origX, origY, moved } = draggingNode;
      setDraggingNode(null);
      if (moved && (currX !== origX || currY !== origY)) {
        onMoveNode(nodeId, currX, currY);
      }
    }
  };

  const handleCanvasDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const templateId = e.dataTransfer.getData("application/gns3-template-id");
    if (!templateId) return;
    const pt = clientToSvg(e.clientX, e.clientY);
    onDropTemplate(templateId, snapCoord(pt.x), snapCoord(pt.y));
  };

  const activeNodeMenu = nodeMenu ? nodeMap.get(nodeMenu.nodeId) || null : null;
  const activeLinkMenu = linkMenu ? links.find((l) => l.linkId === linkMenu.linkId) || null : null;

  return (
    <div
      ref={containerRef}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("application/gns3-template-id")) {
          e.preventDefault();
          e.dataTransfer.dropEffect = "copy";
        }
      }}
      onDrop={handleCanvasDrop}
      className="relative flex flex-col rounded-2xl border border-slate-800 bg-[#05080f] overflow-hidden shadow-2xl h-[560px] lg:h-[620px]"
    >
      {/* Top Status & Camera HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 bg-[#0a101d] px-3.5 py-2 text-xs shrink-0">
        <div className="flex items-center gap-2 font-mono text-[11px] text-slate-300">
          {toolMode === "select" && (
            <span className="inline-flex items-center gap-1.5 text-signal">
              <MousePointer className="h-3.5 w-3.5" />
              Mover / Seleccionar · Arrastra equipos o doble clic para consola
            </span>
          )}
          {toolMode === "connect" && (
            <span className="inline-flex items-center gap-1.5 text-amber-300">
              <Cable className="h-3.5 w-3.5" />
              {pendingCable
                ? `Origen: ${pendingCable.sourceNode.name} (${pendingCable.sourcePort.shortName}) → Haz clic en el equipo destino`
                : "Modo Cableado: Haz clic en el primer equipo para elegir interfaz"}
            </span>
          )}
          {toolMode === "note" && (
            <span className="inline-flex items-center gap-1.5 text-indigo-300">
              <StickyNote className="h-3.5 w-3.5" />
              Haz clic en cualquier parte del lienzo para añadir una nota de subred
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {pendingCable && (
            <button
              type="button"
              onClick={() => {
                setPendingCable(null);
                setPortPicker(null);
              }}
              className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-2 py-1 font-mono text-[10px] text-amber-300 hover:bg-amber-500/20"
            >
              Cancelar Cable (Esc)
            </button>
          )}
          <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#05080f] p-0.5 font-mono text-[10px]">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.45, +(z - 0.15).toFixed(2)))}
              className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white transition"
              title="Alejar"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              className="rounded px-1.5 py-0.5 text-slate-300 hover:bg-slate-800 hover:text-signal transition"
              title="Restablecer encuadre"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.4, +(z + 0.15).toFixed(2)))}
              className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white transition"
              title="Acercar"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-signal transition"
              title="Encajar topología"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Interactive SVG Canvas */}
      <div className="relative flex-1 min-h-0 overflow-hidden">
        <svg
          ref={svgRef}
          viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
          className={`h-full w-full select-none ${
            toolMode === "connect" || toolMode === "note"
              ? "cursor-crosshair"
              : "cursor-grab active:cursor-grabbing"
          }`}
          onPointerDown={handleSvgPointerDown}
          onPointerMove={handleSvgPointerMove}
          onPointerUp={handleSvgPointerUp}
          onPointerLeave={handleSvgPointerUp}
        >
          <defs>
            <pattern id="gns3-grid-sm" width="20" height="20" patternUnits="userSpaceOnUse">
              <path
                d="M 20 0 L 0 0 0 20"
                fill="none"
                stroke="rgba(148,163,184,0.05)"
                strokeWidth="0.8"
              />
            </pattern>
            <pattern id="gns3-grid-lg" width="100" height="100" patternUnits="userSpaceOnUse">
              <rect width="100" height="100" fill="url(#gns3-grid-sm)" />
              <path
                d="M 100 0 L 0 0 0 100"
                fill="none"
                stroke="rgba(56,240,200,0.08)"
                strokeWidth="1"
              />
            </pattern>
            <filter id="studio-glow" x="-25%" y="-25%" width="150%" height="150%">
              <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#38f0c8" floodOpacity="0.45" />
            </filter>
          </defs>

          <rect
            data-bg="1"
            x={bounds.minX - bounds.width * 2}
            y={bounds.minY - bounds.height * 2}
            width={bounds.width * 5}
            height={bounds.height * 5}
            fill="url(#gns3-grid-lg)"
          />

          {/* Drawings / Notes */}
          {drawings.map((d) => (
            <g
              key={d.drawingId}
              transform={`translate(${d.x}, ${d.y})`}
              className="cursor-pointer group"
              onDoubleClick={(e) => {
                e.stopPropagation();
                onDeleteDrawing(d.drawingId);
              }}
            >
              <rect
                x="-6"
                y="-16"
                width={Math.max(96, d.text.length * 7.5 + 24)}
                height="26"
                rx="6"
                fill="rgba(15, 23, 42, 0.88)"
                stroke="rgba(56, 240, 200, 0.35)"
                strokeWidth="1"
              />
              <text
                x="4"
                y="1"
                fill="#e2e8f0"
                fontSize="11"
                fontFamily="monospace"
                fontWeight="600"
              >
                {d.text || "Nota"}
              </text>
            </g>
          ))}

          {/* Rubber-band active cable preview */}
          {pendingCable && (() => {
            const pSrc = effectiveNodePos(pendingCable.sourceNode);
            return (
              <line
                x1={pSrc.x}
                y1={pSrc.y}
                x2={cursorSvg.x}
                y2={cursorSvg.y}
                stroke="#fbbf24"
                strokeWidth="2.5"
                strokeDasharray="6 4"
                pointerEvents="none"
              />
            );
          })()}

          {/* Links */}
          {links.map((lk) => {
            const nodeA = nodeMap.get(lk.aNodeId);
            const nodeB = nodeMap.get(lk.bNodeId);
            if (!nodeA || !nodeB) return null;
            const posA = effectiveNodePos(nodeA);
            const posB = effectiveNodePos(nodeB);
            const up = nodeA.status === "started" && nodeB.status === "started";
            const isSelected = selectedLinkId === lk.linkId;
            const isHighlighted =
              isSelected || hoveredNodeId === lk.aNodeId || hoveredNodeId === lk.bNodeId;

            const pAx = posA.x + (posB.x - posA.x) * 0.25;
            const pAy = posA.y + (posB.y - posA.y) * 0.25;
            const pBx = posB.x + (posA.x - posB.x) * 0.25;
            const pBy = posB.y + (posA.y - posB.y) * 0.25;

            return (
              <g
                key={lk.linkId}
                className="cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectNode(null);
                  onSelectLink(lk.linkId);
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onSelectLink(lk.linkId);
                  const pos = getRelativePopupCoords(e.clientX, e.clientY, 220, 140);
                  setNodeMenu(null);
                  setLinkMenu({ linkId: lk.linkId, ...pos });
                }}
              >
                <line
                  x1={posA.x}
                  y1={posA.y}
                  x2={posB.x}
                  y2={posB.y}
                  stroke="transparent"
                  strokeWidth={14}
                />
                <line
                  x1={posA.x}
                  y1={posA.y}
                  x2={posB.x}
                  y2={posB.y}
                  stroke={
                    lk.capturing
                      ? "#f43f5e"
                      : isSelected
                      ? "#fbbf24"
                      : isHighlighted
                      ? "#38f0c8"
                      : up
                      ? "#10b981"
                      : "#475569"
                  }
                  strokeWidth={lk.capturing || isSelected ? 3 : isHighlighted ? 2.6 : 2}
                  strokeDasharray={lk.capturing ? "6 4" : undefined}
                />

                {/* Status endpoint dots like GNS3 */}
                <circle
                  cx={posA.x + (posB.x - posA.x) * 0.14}
                  cy={posA.y + (posB.y - posA.y) * 0.14}
                  r="3.2"
                  fill={nodeA.status === "started" ? "#34d399" : "#f43f5e"}
                />
                <circle
                  cx={posB.x + (posA.x - posB.x) * 0.14}
                  cy={posB.y + (posA.y - posB.y) * 0.14}
                  r="3.2"
                  fill={nodeB.status === "started" ? "#34d399" : "#f43f5e"}
                />

                {lk.capturing && (
                  <g transform={`translate(${(posA.x + posB.x) / 2}, ${(posA.y + posB.y) / 2})`}>
                    <circle r="8" fill="#4c0519" stroke="#f43f5e" strokeWidth="1.5" />
                    <circle r="3.5" fill="#fb7185" className="animate-pulse" />
                  </g>
                )}

                {showInterfaceLabels && (
                  <>
                    <rect
                      x={pAx - 22}
                      y={pAy - 9}
                      width="44"
                      height="16"
                      rx="4"
                      fill="#070c16"
                      stroke={up ? "#10b981" : "#334155"}
                      strokeWidth="0.9"
                    />
                    <text
                      x={pAx}
                      y={pAy + 2}
                      textAnchor="middle"
                      fill="#cbd5e1"
                      fontSize="8"
                      fontFamily="monospace"
                    >
                      {lk.aPortLabel.slice(0, 7)}
                    </text>

                    <rect
                      x={pBx - 22}
                      y={pBy - 9}
                      width="44"
                      height="16"
                      rx="4"
                      fill="#070c16"
                      stroke={up ? "#10b981" : "#334155"}
                      strokeWidth="0.9"
                    />
                    <text
                      x={pBx}
                      y={pBy + 2}
                      textAnchor="middle"
                      fill="#cbd5e1"
                      fontSize="8"
                      fontFamily="monospace"
                    >
                      {lk.bPortLabel.slice(0, 7)}
                    </text>
                  </>
                )}
              </g>
            );
          })}

          {/* Nodes */}
          {nodes.map((node) => {
            const pos = effectiveNodePos(node);
            const meta = getNodeVisualMeta(node);
            const isRunning = node.status === "started";
            const isSelected = selectedNodeId === node.nodeId;
            const isHovered = hoveredNodeId === node.nodeId;
            const isWireSource = pendingCable?.sourceNode.nodeId === node.nodeId;

            return (
              <g
                key={node.nodeId}
                transform={`translate(${pos.x}, ${pos.y})`}
                className={toolMode === "select" ? "cursor-move" : "cursor-pointer"}
                onMouseEnter={() => setHoveredNodeId(node.nodeId)}
                onMouseLeave={() => setHoveredNodeId(null)}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setNodeMenu(null);
                  setLinkMenu(null);

                  if (toolMode === "connect") {
                    const popup = getRelativePopupCoords(e.clientX, e.clientY, 240, 250);
                    setPortPicker({ node, screenX: popup.x, screenY: popup.y });
                    return;
                  }

                  onSelectLink(null);
                  onSelectNode(node.nodeId);

                  if (toolMode === "select" && e.button === 0) {
                    const pt = clientToSvg(e.clientX, e.clientY);
                    setDraggingNode({
                      nodeId: node.nodeId,
                      startSvgX: pt.x,
                      startSvgY: pt.y,
                      origX: node.x,
                      origY: node.y,
                      currX: node.x,
                      currY: node.y,
                      moved: false,
                    });
                  }
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  if (toolMode === "select") {
                    onOpenConsole(node);
                  }
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onSelectNode(node.nodeId);
                  const posMenu = getRelativePopupCoords(e.clientX, e.clientY, 240, 280);
                  setLinkMenu(null);
                  setNodeMenu({ nodeId: node.nodeId, ...posMenu });
                }}
              >
                {(isSelected || isHovered || isWireSource) && (
                  <rect
                    x="-50"
                    y="-38"
                    width="100"
                    height="76"
                    rx="14"
                    fill="none"
                    stroke={isWireSource ? "#fbbf24" : meta.color}
                    strokeWidth={isSelected || isWireSource ? 2.2 : 1.5}
                    filter="url(#studio-glow)"
                  />
                )}

                <rect
                  x="-44"
                  y="-32"
                  width="88"
                  height="64"
                  rx="11"
                  fill="#0b1322"
                  stroke={isSelected ? "#ffffff" : meta.color}
                  strokeWidth={isSelected ? 2 : 1.5}
                />

                {/* Top badge + Status LED */}
                <rect
                  x="-37"
                  y="-26"
                  width="28"
                  height="13"
                  rx="4"
                  fill={`${meta.color}22`}
                />
                <text
                  x="-23"
                  y="-17"
                  textAnchor="middle"
                  fill={meta.color}
                  fontSize="8"
                  fontFamily="monospace"
                  fontWeight="700"
                >
                  {meta.badge}
                </text>

                <circle
                  cx="33"
                  cy="-20"
                  r="4"
                  fill={
                    isRunning
                      ? "#34d399"
                      : node.status === "suspended"
                      ? "#fbbf24"
                      : "#f43f5e"
                  }
                  className={isRunning ? "animate-pulse" : ""}
                />

                <text
                  x="0"
                  y="3"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="11.5"
                  fontWeight="bold"
                  fontFamily="sans-serif"
                >
                  {node.name.slice(0, 12)}
                </text>

                <text
                  x="0"
                  y="19"
                  textAnchor="middle"
                  fill={node.consolePort ? "#38f0c8" : "#64748b"}
                  fontSize="8.5"
                  fontFamily="monospace"
                >
                  {node.consolePort
                    ? `:${node.consolePort} · ${node.ports.filter((p) => p.linkId).length}/${node.ports.length}p`
                    : `${node.ports.filter((p) => p.linkId).length}/${node.ports.length} puertos`}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Empty Canvas Hint */}
        {nodes.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
            <div className="rounded-2xl border border-dashed border-slate-700/80 bg-[#070b14]/80 px-6 py-5 max-w-md space-y-1.5 backdrop-blur-sm">
              <div className="text-sm font-bold text-white">Lienzo GNS3 Listo</div>
              <p className="text-xs text-slate-400">
                Arrastra cualquier equipo desde el panel izquierdo hacia aquí (o haz clic en su botón <strong>+ Añadir</strong>) para construir tu topología en vivo.
              </p>
            </div>
          </div>
        )}

        {/* Interactive Cable Port Picker Popover */}
        {portPicker && (
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ left: portPicker.screenX, top: portPicker.screenY }}
            className="absolute z-40 w-60 rounded-xl border border-signal/40 bg-[#0a101d]/95 shadow-2xl backdrop-blur-md overflow-hidden text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-800 bg-[#060911] px-3 py-2">
              <span className="font-mono font-bold text-white truncate">
                {pendingCable ? `Conectar a ${portPicker.node.name}` : `Origen: ${portPicker.node.name}`}
              </span>
              <button
                type="button"
                onClick={() => setPortPicker(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="max-h-52 overflow-y-auto p-1.5 space-y-1">
              {portPicker.node.ports.length === 0 ? (
                <div className="p-2 text-[11px] text-slate-400">
                  Este dispositivo no reporta puertos configurados.
                </div>
              ) : (
                portPicker.node.ports.map((pt) => {
                  const busy = !!pt.linkId;
                  const sameNode = pendingCable?.sourceNode.nodeId === portPicker.node.nodeId;
                  const disabled = busy || sameNode;
                  return (
                    <button
                      key={`${pt.adapterNumber}-${pt.portNumber}`}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        if (!pendingCable) {
                          setPendingCable({ sourceNode: portPicker.node, sourcePort: pt });
                          setPortPicker(null);
                        } else {
                          onConnectPorts(
                            pendingCable.sourceNode,
                            pendingCable.sourcePort,
                            portPicker.node,
                            pt
                          );
                          setPendingCable(null);
                          setPortPicker(null);
                        }
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 font-mono text-[11px] transition ${
                        disabled
                          ? "opacity-45 cursor-not-allowed bg-slate-900/60 text-slate-500"
                          : "bg-[#05080f] text-slate-200 hover:bg-signal/15 hover:text-signal"
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            busy ? "bg-rose-400" : "bg-emerald-400"
                          }`}
                        />
                        {pt.name}
                      </span>
                      <span className="text-[10px] text-slate-400 truncate max-w-[90px]">
                        {busy ? `→ ${pt.peerNodeName}` : "Libre"}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Inline Note Creator */}
        {noteInput && (
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              if (noteInput.text.trim()) {
                onAddNote(noteInput.text.trim(), noteInput.svgX, noteInput.svgY);
              }
              setNoteInput(null);
            }}
            style={{ left: noteInput.screenX, top: noteInput.screenY }}
            className="absolute z-40 w-64 rounded-xl border border-indigo-500/40 bg-[#0a101d]/95 p-3 shadow-2xl space-y-2 text-xs"
          >
            <div className="font-mono text-[10px] font-bold text-indigo-300">
              Añadir etiqueta en ({noteInput.svgX}, {noteInput.svgY})
            </div>
            <input
              autoFocus
              value={noteInput.text}
              onChange={(e) =>
                setNoteInput((prev) => (prev ? { ...prev, text: e.target.value } : null))
              }
              placeholder="Ej: VLAN 10 · 192.168.10.0/24"
              className="w-full rounded-lg border border-slate-700 bg-[#05080f] px-2.5 py-1.5 font-mono text-xs text-white focus:border-signal focus:outline-none"
            />
            <div className="flex justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setNoteInput(null)}
                className="rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] text-slate-300"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-lg bg-signal px-3 py-1 text-[11px] font-bold text-ink-950"
              >
                Guardar
              </button>
            </div>
          </form>
        )}

        {/* Node Right-Click Context Menu */}
        {nodeMenu && activeNodeMenu && (
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ left: nodeMenu.x, top: nodeMenu.y }}
            className="absolute z-40 w-60 rounded-xl border border-slate-700 bg-[#0a101d]/95 shadow-2xl backdrop-blur-md overflow-hidden text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-800 bg-[#060911] px-3.5 py-2.5">
              <span className="font-mono font-bold text-white truncate">{activeNodeMenu.name}</span>
              {activeNodeMenu.consolePort && (
                <span className="font-mono text-[10px] text-signal">:{activeNodeMenu.consolePort}</span>
              )}
            </div>
            <div className="p-1.5 space-y-0.5">
              {activeNodeMenu.consolePort && activeNodeMenu.status === "started" && (
                <>
                  <button
                    onClick={() => {
                      onOpenConsole(activeNodeMenu);
                      setNodeMenu(null);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-semibold text-signal hover:bg-signal/15"
                  >
                    <Terminal className="h-3.5 w-3.5" /> Abrir Consola VT100
                  </button>

                  <button
                    onClick={() => {
                      launchExternalConsole({
                        host: gns3Host,
                        port: activeNodeMenu.consolePort!,
                        consoleType: activeNodeMenu.consoleType || "telnet",
                        nodeName: activeNodeMenu.name,
                      });
                      setNodeMenu(null);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-amber-300 hover:bg-amber-500/15"
                  >
                    <MonitorUp className="h-3.5 w-3.5" /> Consola Externa (PuTTY / {(activeNodeMenu.consoleType || "telnet").toUpperCase()})
                  </button>
                </>
              )}
              {activeNodeMenu.webConsoleUrl && (
                <a
                  href={activeNodeMenu.webConsoleUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setNodeMenu(null)}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-slate-200 hover:bg-slate-800/70"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-slate-400" /> Abrir en GNS3 Web UI
                </a>
              )}
              {activeNodeMenu.consolePort && (
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(`telnet ${gns3Host} ${activeNodeMenu.consolePort}`);
                    setCopiedTelnet(true);
                    setTimeout(() => setCopiedTelnet(false), 1500);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-slate-300 hover:bg-slate-800/70"
                >
                  {copiedTelnet ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-slate-400" />
                  )}
                  <span>{copiedTelnet ? "¡Copiado!" : `Copiar telnet :${activeNodeMenu.consolePort}`}</span>
                </button>
              )}
              {onConfigureNode && (
                <button
                  onClick={() => {
                    onConfigureNode(activeNodeMenu);
                    setNodeMenu(null);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-semibold text-indigo-300 hover:bg-indigo-500/15"
                >
                  <Settings2 className="h-3.5 w-3.5" /> Configurar Nodo y Puertos...
                </button>
              )}
              <div className="my-1 border-t border-slate-800" />
              {activeNodeMenu.status !== "started" ? (
                <button
                  onClick={() => {
                    onNodeAction(activeNodeMenu, "start");
                    setNodeMenu(null);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-emerald-300 hover:bg-emerald-500/15"
                >
                  <Play className="h-3.5 w-3.5" /> Iniciar Nodo
                </button>
              ) : (
                <>
                  <button
                    onClick={() => {
                      onNodeAction(activeNodeMenu, "suspend");
                      setNodeMenu(null);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-amber-300 hover:bg-amber-500/15"
                  >
                    <Pause className="h-3.5 w-3.5" /> Suspender Nodo
                  </button>
                  <button
                    onClick={() => {
                      onNodeAction(activeNodeMenu, "reload");
                      setNodeMenu(null);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-amber-300 hover:bg-amber-500/15"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reiniciar (Reload)
                  </button>
                  <button
                    onClick={() => {
                      onNodeAction(activeNodeMenu, "stop");
                      setNodeMenu(null);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-rose-300 hover:bg-rose-500/15"
                  >
                    <Square className="h-3.5 w-3.5" /> Detener Nodo
                  </button>
                </>
              )}
              <div className="my-1 border-t border-slate-800" />
              <button
                onClick={() => {
                  onNodeAction(activeNodeMenu, "delete");
                  setNodeMenu(null);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-semibold text-rose-400 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" /> Eliminar Nodo de GNS3
              </button>
            </div>
          </div>
        )}

        {/* Link Right-Click Context Menu */}
        {linkMenu && activeLinkMenu && (
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ left: linkMenu.x, top: linkMenu.y }}
            className="absolute z-40 w-56 rounded-xl border border-slate-700 bg-[#0a101d]/95 shadow-2xl backdrop-blur-md overflow-hidden text-xs"
          >
            <div className="border-b border-slate-800 bg-[#060911] px-3 py-2 font-mono text-[11px] font-bold text-white truncate">
              {activeLinkMenu.a}:{activeLinkMenu.aPortLabel} ↔ {activeLinkMenu.b}:{activeLinkMenu.bPortLabel}
            </div>
            <div className="p-1.5 space-y-0.5">
              {!activeLinkMenu.capturing ? (
                <button
                  onClick={() => {
                    onLinkAction(activeLinkMenu, "start_capture");
                    setLinkMenu(null);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-rose-300 hover:bg-rose-500/15"
                >
                  <Activity className="h-3.5 w-3.5" /> Iniciar Captura PCAP
                </button>
              ) : (
                <>
                  <button
                    onClick={() => {
                      onLinkAction(activeLinkMenu, "open_capture");
                      setLinkMenu(null);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-signal hover:bg-signal/15"
                  >
                    <Download className="h-3.5 w-3.5" /> Ver Paquetes Live
                  </button>
                  <button
                    onClick={() => {
                      onLinkAction(activeLinkMenu, "stop_capture");
                      setLinkMenu(null);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-amber-300 hover:bg-amber-500/15"
                  >
                    <Square className="h-3.5 w-3.5" /> Detener Captura
                  </button>
                </>
              )}
              <div className="my-1 border-t border-slate-800" />
              <button
                onClick={() => {
                  onLinkAction(activeLinkMenu, "delete");
                  setLinkMenu(null);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-semibold text-rose-400 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" /> Eliminar Enlace
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

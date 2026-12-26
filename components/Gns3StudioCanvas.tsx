"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlignHorizontalJustifyCenter,
  AlignVerticalJustifyCenter,
  ArrowDown,
  ArrowUp,
  Cable,
  Check,
  CheckSquare,
  Copy,
  CopyPlus,
  Download,
  ExternalLink,
  Hand,
  Lock,
  Maximize2,
  MonitorUp,
  MousePointer,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Settings2,
  SlidersHorizontal,
  Square,
  StickyNote,
  Terminal,
  Trash2,
  Unlock,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { MappedNodePort } from "@/lib/gns3-catalog";
import { launchExternalConsole } from "@/lib/external-console";
import { classifyDeviceKind, NetworkNodeGlyph } from "@/components/NetworkNodeGlyph";
import { copyToClipboard } from "@/lib/clipboard";
import { notifyToast } from "@/lib/toast";

export interface StudioNode {
  nodeId: string;
  name: string;
  templateSlug?: string;
  status: "started" | "stopped" | "suspended";
  nodeType: string;
  category?: string;
  symbol?: string;
  locked?: boolean;
  z?: number;
  x: number;
  y: number;
  consolePort?: number;
  consoleType?: string;
  consoleAutoStart?: boolean;
  auxPort?: number;
  ram?: number;
  adapters?: number;
  diskImage?: string;
  properties?: Record<string, any>;
  customAdapters?: any[];
  telnetUrl?: string | null;
  webConsoleUrl?: string;
  ports: MappedNodePort[];
}

export interface StudioLinkFilters {
  delay?: number[];
  packet_loss?: number[];
  frequency_drop?: number[];
  corrupt?: number[];
  bpf?: string[];
}

export interface StudioLink {
  linkId: string;
  a: string;
  aNodeId: string;
  aPort: number;
  aPortLabel: string;
  aPortName?: string;
  b: string;
  bNodeId: string;
  bPort: number;
  bPortLabel: string;
  bPortName?: string;
  capturing?: boolean;
  suspend?: boolean;
  filters?: StudioLinkFilters;
}

export interface StudioDrawing {
  drawingId: string;
  x: number;
  y: number;
  z?: number;
  locked?: boolean;
  text: string;
  kind?: "note" | "rect" | "ellipse" | "line";
  width?: number;
  height?: number;
  fill?: string;
  stroke?: string;
  svg?: string;
}

export type CanvasToolMode = "select" | "pan" | "connect" | "note" | "rect" | "ellipse" | "line";

export type SingleNodeAction =
  | "start"
  | "stop"
  | "reload"
  | "suspend"
  | "duplicate"
  | "lock"
  | "unlock"
  | "raise"
  | "lower"
  | "delete";

export type BatchNodeAction =
  | "start"
  | "stop"
  | "reload"
  | "suspend"
  | "duplicate"
  | "lock"
  | "unlock"
  | "align_h"
  | "align_v"
  | "distribute_h"
  | "delete";

export type StudioLinkAction =
  | "start_capture"
  | "stop_capture"
  | "open_capture"
  | "suspend_toggle"
  | "configure_filters"
  | "delete";

interface Props {
  nodes: StudioNode[];
  links: StudioLink[];
  drawings: StudioDrawing[];
  toolMode: CanvasToolMode;
  snapToGrid: boolean;
  showGrid?: boolean;
  showInterfaceLabels: boolean;
  sceneWidth?: number;
  sceneHeight?: number;
  selectedNodeIds: string[];
  selectedLinkId: string | null;
  gns3Host: string;
  onSelectNodes: (nodeIds: string[]) => void;
  onSelectLink: (linkId: string | null) => void;
  onMoveNodes: (updates: { nodeId: string; x: number; y: number }[]) => void;
  onDropTemplate: (templateId: string, x: number, y: number) => void;
  onConnectPorts: (
    aNode: StudioNode,
    aPort: MappedNodePort,
    bNode: StudioNode,
    bPort: MappedNodePort
  ) => void;
  onAddDrawing: (params: {
    kind: "note" | "rect" | "ellipse" | "line";
    text: string;
    x: number;
    y: number;
    width?: number;
    height?: number;
    fill?: string;
    stroke?: string;
  }) => void;
  onUpdateDrawing: (drawingId: string, payload: Record<string, any>) => void;
  onDeleteDrawing: (drawingId: string) => void;
  onOpenConsole: (node: StudioNode) => void;
  onConfigureNode?: (node: StudioNode) => void;
  onNodeAction: (node: StudioNode, action: SingleNodeAction) => void;
  onBatchNodeAction: (nodeIds: string[], action: BatchNodeAction) => void;
  onLinkAction: (link: StudioLink, action: StudioLinkAction) => void;
}

function getNodeVisualMeta(node: StudioNode) {
  const sym = (node.symbol || "").toLowerCase();
  const t = `${node.nodeType} ${node.category || ""} ${node.name} ${sym}`.toLowerCase();
  if (sym.includes("wireless_router") || t.includes("wireless") || t.includes("vwlc")) {
    return { color: "#38bdf8", badge: "WLC" };
  }
  if (sym.includes("docker_guest") || node.nodeType === "docker") {
    return { color: "#38bdf8", badge: "DCK" };
  }
  if (sym.includes("multilayer") || t.includes("vios_l2") || t.includes("vios-l2") || t.includes("cat9") || t.includes("l3-sw")) {
    return { color: "#38bdf8", badge: "L2/3" };
  }
  if (sym.includes("firewall") || t.includes("forti") || t.includes("asa") || t.includes("firewall") || t.includes("pfsense")) {
    return { color: "#f87171", badge: "FW" };
  }
  if (sym.includes("ethernet_hub") || node.nodeType === "ethernet_hub") {
    return { color: "#93c5fd", badge: "HUB" };
  }
  if (sym.includes("ethernet_switch") || t.includes("switch") || t.includes("nexus")) {
    return { color: "#60a5fa", badge: "SW" };
  }
  if (sym.includes("nat") || node.nodeType === "nat") {
    return { color: "#10b981", badge: "NAT" };
  }
  if (sym.includes("cloud") || node.nodeType === "cloud") {
    return { color: "#34d399", badge: "CLD" };
  }
  if (sym.includes("vpcs") || node.nodeType === "vpcs") {
    return { color: "#a78bfa", badge: "PC" };
  }
  if (sym.includes("server") || t.includes("linux") || t.includes("ubuntu") || t.includes("noble") || t.includes("rocky") || t.includes("kali")) {
    return { color: "#c084fc", badge: "SRV" };
  }
  if (sym.includes("router") || node.category === "router" || t.includes("vios") || t.includes("csr") || t.includes("c8000") || t.includes("chr") || t.includes("router")) {
    return { color: "#38f0c8", badge: "RTR" };
  }
  return { color: "#a78bfa", badge: "VM" };
}

function summarizeFilters(filters?: StudioLinkFilters): string | null {
  if (!filters) return null;
  const parts: string[] = [];
  if (Array.isArray(filters.delay) && filters.delay[0] > 0) {
    parts.push(`${filters.delay[0]}ms`);
  }
  if (Array.isArray(filters.packet_loss) && filters.packet_loss[0] > 0) {
    parts.push(`${filters.packet_loss[0]}% loss`);
  }
  if (Array.isArray(filters.frequency_drop) && filters.frequency_drop[0] !== undefined && filters.frequency_drop[0] !== 0) {
    parts.push(`drop 1/${Math.abs(filters.frequency_drop[0])}`);
  }
  if (Array.isArray(filters.corrupt) && filters.corrupt[0] > 0) {
    parts.push(`${filters.corrupt[0]}% corrupt`);
  }
  if (Array.isArray(filters.bpf) && typeof filters.bpf[0] === "string" && filters.bpf[0].trim()) {
    const cleanBpf = filters.bpf[0].trim();
    parts.push(`BPF: ${cleanBpf.length > 14 ? `${cleanBpf.slice(0, 14)}…` : cleanBpf}`);
  }
  return parts.length > 0 ? parts.join(" · ") : null;
}

export function Gns3StudioCanvas({
  nodes,
  links,
  drawings,
  toolMode,
  snapToGrid,
  showGrid = true,
  showInterfaceLabels,
  sceneWidth,
  sceneHeight,
  selectedNodeIds,
  selectedLinkId,
  gns3Host,
  onSelectNodes,
  onSelectLink,
  onMoveNodes,
  onDropTemplate,
  onConnectPorts,
  onAddDrawing,
  onUpdateDrawing,
  onDeleteDrawing,
  onOpenConsole,
  onConfigureNode,
  onNodeAction,
  onBatchNodeAction,
  onLinkAction,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [copiedTelnet, setCopiedTelnet] = useState(false);

  const selectedSet = useMemo(() => new Set(selectedNodeIds), [selectedNodeIds]);

  // Panning state & rAF throttling for pointermove
  const panDragRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const moveRafRef = useRef<number>(0);
  const latestPointerRef = useRef<{ clientX: number; clientY: number } | null>(null);

  useEffect(() => {
    return () => {
      if (moveRafRef.current) cancelAnimationFrame(moveRafRef.current);
    };
  }, []);

  // Rubber-band box selection state
  const [marquee, setMarquee] = useState<{
    startX: number;
    startY: number;
    currX: number;
    currY: number;
    additive: boolean;
  } | null>(null);

  // Group / Single node dragging state
  const [draggingGroup, setDraggingGroup] = useState<{
    startSvgX: number;
    startSvgY: number;
    dx: number;
    dy: number;
    moved: boolean;
    origins: Record<string, { x: number; y: number }>;
  } | null>(null);

  // Drawing dragging state
  const [draggingDrawing, setDraggingDrawing] = useState<{
    drawingId: string;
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

  // Drawing creation / edit modal/popover (for note, rect, ellipse, line)
  const [drawingInput, setDrawingInput] = useState<{
    editingDrawingId?: string;
    kind: "note" | "rect" | "ellipse" | "line";
    svgX: number;
    svgY: number;
    screenX: number;
    screenY: number;
    text: string;
    width: number;
    height: number;
    stroke: string;
    fill: string;
  } | null>(null);

  // Context menus
  const [nodeMenu, setNodeMenu] = useState<{ nodeId: string; x: number; y: number } | null>(null);
  const [linkMenu, setLinkMenu] = useState<{ linkId: string; x: number; y: number } | null>(null);
  const [drawingMenu, setDrawingMenu] = useState<{ drawingId: string; x: number; y: number } | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);

      if (e.key === "Escape") {
        setPortPicker(null);
        setPendingCable(null);
        setNodeMenu(null);
        setLinkMenu(null);
        setDrawingMenu(null);
        setDrawingInput(null);
        setMarquee(null);
        return;
      }

      if (inInput) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a") {
        e.preventDefault();
        onSelectNodes(nodes.map((n) => n.nodeId));
        return;
      }

      if ((e.key === "Delete" || e.key === "Backspace") && selectedNodeIds.length > 0) {
        e.preventDefault();
        onBatchNodeAction(selectedNodeIds, "delete");
      }
    };

    const closeAllMenus = () => {
      setNodeMenu(null);
      setLinkMenu(null);
      setDrawingMenu(null);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("click", closeAllMenus);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("click", closeAllMenus);
    };
  }, [nodes, selectedNodeIds, onSelectNodes, onBatchNodeAction]);

  // Reset cable wiring when switching out of connect mode
  useEffect(() => {
    if (toolMode !== "connect") {
      setPortPicker(null);
      setPendingCable(null);
    }
    if (!["note", "rect", "ellipse", "line"].includes(toolMode)) {
      setDrawingInput(null);
    }
  }, [toolMode]);

  const bounds = useMemo(() => {
    if (nodes.length === 0 && drawings.length === 0) {
      return { minX: -480, maxX: 480, minY: -280, maxY: 280, width: 960, height: 560 };
    }
    const xs = [...nodes.map((n) => n.x), ...drawings.map((d) => d.x)];
    const ys = [...nodes.map((n) => n.y), ...drawings.map((d) => d.y)];
    const minX = Math.min(...xs, -260) - 160;
    const maxX = Math.max(...xs, 260) + 160;
    const minY = Math.min(...ys, -180) - 120;
    const maxY = Math.max(...ys, 180) + 120;
    return {
      minX,
      maxX,
      minY,
      maxY,
      width: Math.max(820, maxX - minX),
      height: Math.max(460, maxY - minY),
    };
  }, [nodes, drawings]);

  const vbW = bounds.width / zoom;
  const vbH = bounds.height / zoom;
  const vbX = bounds.minX + (bounds.width - vbW) / 2 - pan.x;
  const vbY = bounds.minY + (bounds.height - vbH) / 2 - pan.y;

  const zoomRef = useRef(zoom);
  const panRef = useRef(pan);
  const boundsRef = useRef(bounds);
  zoomRef.current = zoom;
  panRef.current = pan;
  boundsRef.current = bounds;

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const onNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = svgEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const curZoom = zoomRef.current;
      const curPan = panRef.current;
      const b = boundsRef.current;

      const curVbW = b.width / curZoom;
      const curVbH = b.height / curZoom;
      const curVbX = b.minX + (b.width - curVbW) / 2 - curPan.x;
      const curVbY = b.minY + (b.height - curVbH) / 2 - curPan.y;

      const fx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const fy = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));

      const svgCursorX = curVbX + fx * curVbW;
      const svgCursorY = curVbY + fy * curVbH;

      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      const nextZoom = Math.max(0.35, Math.min(2.6, +(curZoom * factor).toFixed(3)));
      if (nextZoom === curZoom) return;

      const nextVbW = b.width / nextZoom;
      const nextVbH = b.height / nextZoom;
      const nextPanX = b.minX + (b.width - nextVbW) / 2 + fx * nextVbW - svgCursorX;
      const nextPanY = b.minY + (b.height - nextVbH) / 2 + fy * nextVbH - svgCursorY;

      setZoom(nextZoom);
      setPan({ x: nextPanX, y: nextPanY });
    };

    svgEl.addEventListener("wheel", onNativeWheel, { passive: false });
    return () => {
      svgEl.removeEventListener("wheel", onNativeWheel);
    };
  }, []);

  const handleFitToTopology = () => {
    if (nodes.length === 0 && drawings.length === 0) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      return;
    }

    const minContentX = Math.min(
      ...nodes.map((n) => n.x - 65),
      ...drawings.map((d) => d.x - 20)
    );
    const maxContentX = Math.max(
      ...nodes.map((n) => n.x + 65),
      ...drawings.map((d) => d.x + (d.width || 120) + 20)
    );
    const minContentY = Math.min(
      ...nodes.map((n) => n.y - 55),
      ...drawings.map((d) => d.y - 25)
    );
    const maxContentY = Math.max(
      ...nodes.map((n) => n.y + 55),
      ...drawings.map((d) => d.y + (d.height || 40) + 20)
    );

    const contentW = Math.max(240, maxContentX - minContentX + 120);
    const contentH = Math.max(180, maxContentY - minContentY + 100);
    const centerX = (minContentX + maxContentX) / 2;
    const centerY = (minContentY + maxContentY) / 2;

    const svgRect = svgRef.current?.getBoundingClientRect();
    let ratioScale = 1;
    if (svgRect && svgRect.width > 0 && svgRect.height > 0) {
      const viewAspect = svgRect.width / svgRect.height;
      const boundsAspect = bounds.width / bounds.height;
      if (viewAspect > boundsAspect) {
        // SVG width expanded beyond bounds aspect
        ratioScale = Math.min(bounds.height / contentH, (bounds.height * viewAspect) / contentW);
      } else {
        ratioScale = Math.min(bounds.width / contentW, (bounds.width / viewAspect) / contentH);
      }
    } else {
      ratioScale = Math.min(bounds.width / contentW, bounds.height / contentH);
    }

    const targetZoom = Math.max(0.35, Math.min(2.2, +ratioScale.toFixed(2)));
    const boundsCenterX = bounds.minX + bounds.width / 2;
    const boundsCenterY = bounds.minY + bounds.height / 2;

    setZoom(targetZoom);
    setPan({
      x: boundsCenterX - centerX,
      y: boundsCenterY - centerY,
    });
  };

  const openEditDrawingPopover = (d: StudioDrawing, clientX?: number, clientY?: number) => {
    const fallbackPop = containerRef.current
      ? {
          x: Math.max(16, Math.min(containerRef.current.clientWidth - 290, 80)),
          y: Math.max(16, Math.min(containerRef.current.clientHeight - 250, 80)),
        }
      : { x: 40, y: 40 };
    const pop =
      typeof clientX === "number" && typeof clientY === "number"
        ? getRelativePopupCoords(clientX, clientY, 290, 250)
        : fallbackPop;
    setDrawingInput({
      editingDrawingId: d.drawingId,
      kind: d.kind || "note",
      svgX: d.x,
      svgY: d.y,
      screenX: pop.x,
      screenY: pop.y,
      text: d.text || "",
      width: d.width || (d.kind === "note" ? 140 : 220),
      height: d.height || (d.kind === "line" ? 16 : d.kind === "note" ? 32 : 130),
      stroke: d.stroke || "#38f0c8",
      fill: d.fill || "#0ea5e918",
    });
  };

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
    if (draggingGroup && draggingGroup.origins[n.nodeId]) {
      const orig = draggingGroup.origins[n.nodeId];
      return {
        x: snapCoord(orig.x + draggingGroup.dx),
        y: snapCoord(orig.y + draggingGroup.dy),
      };
    }
    return { x: n.x, y: n.y };
  };

  const effectiveDrawingPos = (d: StudioDrawing) => {
    if (draggingDrawing && draggingDrawing.drawingId === d.drawingId) {
      return { x: draggingDrawing.currX, y: draggingDrawing.currY };
    }
    return { x: d.x, y: d.y };
  };

  const nodeMap = useMemo(() => {
    const m = new Map<string, StudioNode>();
    nodes.forEach((n) => m.set(n.nodeId, n));
    return m;
  }, [nodes]);

  const sortedNodes = useMemo(
    () => [...nodes].sort((a, b) => (a.z ?? 1) - (b.z ?? 1)),
    [nodes]
  );

  const sortedDrawings = useMemo(
    () => [...drawings].sort((a, b) => (a.z ?? 0) - (b.z ?? 0)),
    [drawings]
  );

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const isBg = e.target === svgRef.current || (e.target as Element).getAttribute("data-bg") === "1";
    if (!isBg) return;

    setNodeMenu(null);
    setLinkMenu(null);
    setDrawingMenu(null);
    setPortPicker(null);

    if (e.button === 1 || e.altKey || toolMode === "pan") {
      panDragRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
      return;
    }

    if (toolMode === "note" || toolMode === "rect" || toolMode === "ellipse" || toolMode === "line") {
      const pt = clientToSvg(e.clientX, e.clientY);
      const pop = getRelativePopupCoords(e.clientX, e.clientY, 270, 220);
      setDrawingInput({
        kind: toolMode,
        svgX: snapCoord(pt.x),
        svgY: snapCoord(pt.y),
        screenX: pop.x,
        screenY: pop.y,
        text: toolMode === "line" ? "" : toolMode === "note" ? "" : "VLAN 10 / DMZ",
        width: toolMode === "rect" || toolMode === "ellipse" ? 220 : 200,
        height: toolMode === "rect" || toolMode === "ellipse" ? 130 : 16,
        stroke: "#38f0c8",
        fill: "#0ea5e918",
      });
      return;
    }

    if (toolMode === "select" && e.button === 0) {
      const pt = clientToSvg(e.clientX, e.clientY);
      const additive = e.ctrlKey || e.shiftKey;
      if (!additive) {
        onSelectNodes([]);
        onSelectLink(null);
      }
      setMarquee({
        startX: pt.x,
        startY: pt.y,
        currX: pt.x,
        currY: pt.y,
        additive,
      });
      return;
    }

    panDragRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!pendingCable && !marquee && !draggingGroup && !draggingDrawing && !panDragRef.current) {
      return;
    }
    latestPointerRef.current = { clientX: e.clientX, clientY: e.clientY };
    if (moveRafRef.current) return;

    moveRafRef.current = requestAnimationFrame(() => {
      moveRafRef.current = 0;
      const latest = latestPointerRef.current;
      if (!latest) return;

      if (pendingCable) {
        setCursorSvg(clientToSvg(latest.clientX, latest.clientY));
      }

      if (marquee) {
        const pt = clientToSvg(latest.clientX, latest.clientY);
        setMarquee((prev) => (prev ? { ...prev, currX: pt.x, currY: pt.y } : null));
        return;
      }

      if (draggingGroup) {
        const pt = clientToSvg(latest.clientX, latest.clientY);
        const dx = pt.x - draggingGroup.startSvgX;
        const dy = pt.y - draggingGroup.startSvgY;
        setDraggingGroup((prev) =>
          prev
            ? {
                ...prev,
                dx,
                dy,
                moved: prev.moved || Math.abs(dx) > 3 || Math.abs(dy) > 3,
              }
            : null
        );
        return;
      }

      if (draggingDrawing) {
        const pt = clientToSvg(latest.clientX, latest.clientY);
        const dx = pt.x - draggingDrawing.startSvgX;
        const dy = pt.y - draggingDrawing.startSvgY;
        setDraggingDrawing((prev) =>
          prev
            ? {
                ...prev,
                currX: snapCoord(prev.origX + dx),
                currY: snapCoord(prev.origY + dy),
                moved: prev.moved || Math.abs(dx) > 3 || Math.abs(dy) > 3,
              }
            : null
        );
        return;
      }

      if (panDragRef.current && svgRef.current) {
        const rect = svgRef.current.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const dx = ((latest.clientX - panDragRef.current.x) / rect.width) * vbW;
        const dy = ((latest.clientY - panDragRef.current.y) / rect.height) * vbH;
        setPan({ x: panDragRef.current.panX + dx, y: panDragRef.current.panY + dy });
      }
    });
  };

  const handleSvgPointerUp = () => {
    panDragRef.current = null;

    if (marquee) {
      const minX = Math.min(marquee.startX, marquee.currX);
      const maxX = Math.max(marquee.startX, marquee.currX);
      const minY = Math.min(marquee.startY, marquee.currY);
      const maxY = Math.max(marquee.startY, marquee.currY);
      if (Math.abs(maxX - minX) > 6 || Math.abs(maxY - minY) > 6) {
        const inside = nodes
          .filter((n) => n.x >= minX - 24 && n.x <= maxX + 24 && n.y >= minY - 24 && n.y <= maxY + 24)
          .map((n) => n.nodeId);
        if (marquee.additive) {
          const merged = new Set([...selectedNodeIds, ...inside]);
          onSelectNodes(Array.from(merged));
        } else {
          onSelectNodes(inside);
        }
      }
      setMarquee(null);
    }

    if (draggingGroup) {
      const { origins, dx, dy, moved } = draggingGroup;
      setDraggingGroup(null);
      if (moved) {
        const updates = Object.entries(origins)
          .map(([nodeId, o]) => ({
            nodeId,
            x: snapCoord(o.x + dx),
            y: snapCoord(o.y + dy),
          }))
          .filter((u) => u.x !== origins[u.nodeId].x || u.y !== origins[u.nodeId].y);
        if (updates.length > 0) {
          onMoveNodes(updates);
        }
      }
    }

    if (draggingDrawing) {
      const { drawingId, currX, currY, origX, origY, moved } = draggingDrawing;
      setDraggingDrawing(null);
      if (moved && (currX !== origX || currY !== origY)) {
        onUpdateDrawing(drawingId, { x: currX, y: currY });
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
  const activeDrawingMenu = drawingMenu ? drawings.find((d) => d.drawingId === drawingMenu.drawingId) || null : null;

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
      className="relative flex flex-col rounded-2xl border border-slate-800 bg-[#05080f] overflow-hidden shadow-2xl h-[560px] xl:h-full"
    >
      {/* Top Status & Camera HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 bg-[#0a101d] px-3.5 py-2 text-xs shrink-0">
        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-300">
          {toolMode === "select" && (
            <span className="inline-flex items-center gap-1.5 text-signal">
              <MousePointer className="h-3.5 w-3.5" />
              Arrastra en vacío = caja múltiple · Ctrl+Clic = sumar · Ctrl+A = todos · Alt/Mano = mover cámara
            </span>
          )}
          {toolMode === "pan" && (
            <span className="inline-flex items-center gap-1.5 text-sky-300">
              <Hand className="h-3.5 w-3.5" />
              Modo Mano: Arrastra para desplazar el lienzo (rueda para zoom)
            </span>
          )}
          {toolMode === "connect" && (
            <span className="inline-flex items-center gap-1.5 text-amber-300">
              <Cable className="h-3.5 w-3.5" />
              {pendingCable
                ? `Origen: ${pendingCable.sourceNode.name} (${pendingCable.sourcePort.name}) → Clic en destino`
                : "Modo Cableado: Clic en el primer equipo para elegir interfaz real"}
            </span>
          )}
          {(toolMode === "note" || toolMode === "rect" || toolMode === "ellipse" || toolMode === "line") && (
            <span className="inline-flex items-center gap-1.5 text-indigo-300">
              <StickyNote className="h-3.5 w-3.5" />
              Clic en el lienzo para insertar {toolMode === "note" ? "nota" : toolMode === "rect" ? "rectángulo" : toolMode === "ellipse" ? "elipse" : "línea"}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {selectedNodeIds.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-signal/40 bg-signal/15 px-2 py-0.5 font-mono text-[10px] font-bold text-signal">
              <CheckSquare className="h-3 w-3" /> {selectedNodeIds.length} sel.
            </span>
          )}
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
              onClick={() => setZoom((z) => Math.max(0.35, +(z - 0.15).toFixed(2)))}
              className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white transition"
              title="Alejar"
              aria-label="Alejar zoom del lienzo"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              className="rounded px-1.5 py-0.5 text-slate-300 hover:bg-slate-800 hover:text-signal transition tabular-nums"
              title="Restablecer zoom 100%"
              aria-label="Restablecer zoom al 100%"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.6, +(z + 0.15).toFixed(2)))}
              className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white transition"
              title="Acercar"
              aria-label="Acercar zoom del lienzo"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleFitToTopology}
              className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-signal transition"
              title="Encajar toda la topología"
              aria-label="Encajar toda la topología en la vista"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Multi-Selection Quick Floating Action Bar (just like GNS3 toolbar on multi-select) */}
      {selectedNodeIds.length > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-signal/25 bg-[#07131d] px-3 py-1.5 text-[11px] font-mono shrink-0">
          <span className="text-signal font-bold">
            Selección múltiple ({selectedNodeIds.length} nodos):
          </span>
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => onBatchNodeAction(selectedNodeIds, "start")}
              className="inline-flex items-center gap-1 rounded-md border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-emerald-300 hover:bg-emerald-500/20"
              title="Iniciar todos los seleccionados"
            >
              <Play className="h-3 w-3" /> Iniciar
            </button>
            <button
              type="button"
              onClick={() => onBatchNodeAction(selectedNodeIds, "suspend")}
              className="inline-flex items-center gap-1 rounded-md border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-amber-300 hover:bg-amber-500/20"
            >
              <Pause className="h-3 w-3" /> Suspender
            </button>
            <button
              type="button"
              onClick={() => onBatchNodeAction(selectedNodeIds, "stop")}
              className="inline-flex items-center gap-1 rounded-md border border-rose-500/35 bg-rose-500/10 px-2 py-0.5 text-rose-300 hover:bg-rose-500/20"
            >
              <Square className="h-3 w-3" /> Detener
            </button>
            <button
              type="button"
              onClick={() => onBatchNodeAction(selectedNodeIds, "duplicate")}
              className="inline-flex items-center gap-1 rounded-md border border-sky-500/35 bg-sky-500/10 px-2 py-0.5 text-sky-300 hover:bg-sky-500/20"
            >
              <CopyPlus className="h-3 w-3" /> Duplicar
            </button>
            <button
              type="button"
              onClick={() => onBatchNodeAction(selectedNodeIds, "align_h")}
              className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-slate-200 hover:border-signal hover:text-signal"
              title="Alinear horizontalmente (misma Y)"
            >
              <AlignHorizontalJustifyCenter className="h-3 w-3" /> Alinear H
            </button>
            <button
              type="button"
              onClick={() => onBatchNodeAction(selectedNodeIds, "align_v")}
              className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-slate-200 hover:border-signal hover:text-signal"
              title="Alinear verticalmente (misma X)"
            >
              <AlignVerticalJustifyCenter className="h-3 w-3" /> Alinear V
            </button>
            <button
              type="button"
              onClick={() => onBatchNodeAction(selectedNodeIds, "distribute_h")}
              className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-slate-200 hover:border-signal hover:text-signal"
              title="Espaciar equitativamente"
            >
              Distribuir
            </button>
            <button
              type="button"
              onClick={() => onBatchNodeAction(selectedNodeIds, "lock")}
              className="rounded-md border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-slate-300 hover:text-white"
              title="Bloquear posición"
              aria-label="Bloquear posición de nodos seleccionados"
            >
              <Lock className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => onBatchNodeAction(selectedNodeIds, "unlock")}
              className="rounded-md border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-slate-300 hover:text-white"
              title="Desbloquear posición"
              aria-label="Desbloquear posición de nodos seleccionados"
            >
              <Unlock className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => onBatchNodeAction(selectedNodeIds, "delete")}
              className="inline-flex items-center gap-1 rounded-md border border-rose-500/40 bg-rose-950/60 px-2 py-0.5 text-rose-300 hover:bg-rose-500/30"
            >
              <Trash2 className="h-3 w-3" /> Eliminar
            </button>
            <button
              type="button"
              onClick={() => onSelectNodes([])}
              className="rounded-md px-1.5 py-0.5 text-slate-400 hover:text-white"
              title="Limpiar selección"
              aria-label="Limpiar selección múltiple"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        </div>
      )}

      {/* Interactive SVG Canvas */}
      <div className="relative flex-1 min-h-0 overflow-hidden">
        <svg
          ref={svgRef}
          viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
          className={`h-full w-full select-none ${
            toolMode === "pan"
              ? "cursor-grab active:cursor-grabbing"
              : toolMode === "select"
              ? "cursor-default"
              : "cursor-crosshair"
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
                stroke="rgba(148,163,184,0.06)"
                strokeWidth="0.8"
              />
            </pattern>
            <pattern id="gns3-grid-lg" width="100" height="100" patternUnits="userSpaceOnUse">
              <rect width="100" height="100" fill="url(#gns3-grid-sm)" />
              <path
                d="M 100 0 L 0 0 0 100"
                fill="none"
                stroke="rgba(56,240,200,0.09)"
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
            fill={showGrid ? "url(#gns3-grid-lg)" : "#05080f"}
          />

          {/* Project Scene Bounds Frame */}
          {typeof sceneWidth === "number" &&
            typeof sceneHeight === "number" &&
            sceneWidth > 0 &&
            sceneHeight > 0 && (
              <g pointerEvents="none">
                <rect
                  x={-sceneWidth / 2}
                  y={-sceneHeight / 2}
                  width={sceneWidth}
                  height={sceneHeight}
                  rx="8"
                  fill="none"
                  stroke="rgba(56, 240, 200, 0.18)"
                  strokeWidth="1.5"
                  strokeDasharray="10 6"
                />
                <text
                  x={-sceneWidth / 2 + 12}
                  y={-sceneHeight / 2 + 18}
                  fill="rgba(148, 163, 184, 0.45)"
                  fontSize="10"
                  fontFamily="monospace"
                >
                  Escena GNS3 · {sceneWidth}×{sceneHeight}px
                </text>
              </g>
            )}

          {/* Drawings / Shapes / Notes (ordered by z) */}
          {sortedDrawings.map((d) => {
            const dPos = effectiveDrawingPos(d);
            const w = d.width || Math.max(96, (d.text || "Nota").length * 7.5 + 24);
            const h = d.height || 28;
            const kind = d.kind || "note";
            const fill = d.fill || (kind === "note" ? "rgba(15,23,42,0.88)" : "rgba(14,165,233,0.1)");
            const stroke = d.stroke || "rgba(56,240,200,0.45)";

            return (
              <g
                key={d.drawingId}
                transform={`translate(${dPos.x}, ${dPos.y})`}
                className={d.locked ? "cursor-not-allowed" : "cursor-move"}
                onPointerDown={(e) => {
                  if (toolMode !== "select" || e.button !== 0 || d.locked) return;
                  e.stopPropagation();
                  const pt = clientToSvg(e.clientX, e.clientY);
                  setDraggingDrawing({
                    drawingId: d.drawingId,
                    startSvgX: pt.x,
                    startSvgY: pt.y,
                    origX: d.x,
                    origY: d.y,
                    currX: d.x,
                    currY: d.y,
                    moved: false,
                  });
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  const pos = getRelativePopupCoords(e.clientX, e.clientY, 210, 170);
                  setNodeMenu(null);
                  setLinkMenu(null);
                  setDrawingMenu({ drawingId: d.drawingId, ...pos });
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  openEditDrawingPopover(d, e.clientX, e.clientY);
                }}
              >
                {kind === "rect" && (
                  <>
                    <rect
                      x="0"
                      y="0"
                      width={w}
                      height={h}
                      rx="8"
                      fill={fill}
                      stroke={stroke}
                      strokeWidth="2"
                      strokeDasharray="6 4"
                    />
                    {d.text && (
                      <text x="12" y="22" fill="#e2e8f0" fontSize="12" fontFamily="sans-serif" fontWeight="700">
                        {d.text}
                      </text>
                    )}
                  </>
                )}
                {kind === "ellipse" && (
                  <>
                    <ellipse
                      cx={w / 2}
                      cy={h / 2}
                      rx={Math.max(20, w / 2 - 2)}
                      ry={Math.max(15, h / 2 - 2)}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth="2"
                    />
                    {d.text && (
                      <text
                        x={w / 2}
                        y={h / 2 + 4}
                        textAnchor="middle"
                        fill="#e2e8f0"
                        fontSize="12"
                        fontFamily="sans-serif"
                        fontWeight="700"
                      >
                        {d.text}
                      </text>
                    )}
                  </>
                )}
                {kind === "line" && (
                  <>
                    <line x1="0" y1="8" x2={w} y2="8" stroke="transparent" strokeWidth="14" />
                    <line x1="0" y1="8" x2={w} y2="8" stroke={stroke} strokeWidth="2.5" />
                  </>
                )}
                {kind === "note" && (
                  <>
                    <rect
                      x="-6"
                      y="-16"
                      width={Math.max(96, (d.text || "Nota").length * 7.5 + 24)}
                      height="26"
                      rx="6"
                      fill={fill}
                      stroke={stroke}
                      strokeWidth="1"
                    />
                    <text x="4" y="1" fill="#e2e8f0" fontSize="11" fontFamily="monospace" fontWeight="600">
                      {d.text || "Nota"}
                    </text>
                  </>
                )}
                {d.locked && (
                  <circle cx="4" cy="-4" r="3" fill="#fbbf24" />
                )}
              </g>
            );
          })}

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
            const up = !lk.suspend && nodeA.status === "started" && nodeB.status === "started";
            const isSelected = selectedLinkId === lk.linkId;
            const isHighlighted =
              isSelected ||
              hoveredNodeId === lk.aNodeId ||
              hoveredNodeId === lk.bNodeId ||
              selectedSet.has(lk.aNodeId) ||
              selectedSet.has(lk.bNodeId);

            const pAx = posA.x + (posB.x - posA.x) * 0.25;
            const pAy = posA.y + (posB.y - posA.y) * 0.25;
            const pBx = posB.x + (posA.x - posB.x) * 0.25;
            const pBy = posB.y + (posA.y - posB.y) * 0.25;

            const labelA = lk.aPortLabel || lk.aPortName || `e${lk.aPort}`;
            const labelB = lk.bPortLabel || lk.bPortName || `e${lk.bPort}`;
            const pillWA = Math.max(40, labelA.length * 5.8 + 14);
            const pillWB = Math.max(40, labelB.length * 5.8 + 14);
            const filterSummary = summarizeFilters(lk.filters);

            return (
              <g
                key={lk.linkId}
                className="cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectNodes([]);
                  onSelectLink(lk.linkId);
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onSelectLink(lk.linkId);
                  const pos = getRelativePopupCoords(e.clientX, e.clientY, 240, 210);
                  setNodeMenu(null);
                  setDrawingMenu(null);
                  setLinkMenu({ linkId: lk.linkId, ...pos });
                }}
              >
                <title>
                  {`${lk.a}:${lk.aPortName || labelA} ↔ ${lk.b}:${lk.bPortName || labelB}${lk.suspend ? " [SUSPENDIDO]" : ""}${filterSummary ? ` [${filterSummary}]` : ""}`}
                </title>
                <line x1={posA.x} y1={posA.y} x2={posB.x} y2={posB.y} stroke="transparent" strokeWidth={15} />
                <line
                  x1={posA.x}
                  y1={posA.y}
                  x2={posB.x}
                  y2={posB.y}
                  stroke={
                    lk.suspend
                      ? "#f43f5e"
                      : lk.capturing
                      ? "#fb7185"
                      : filterSummary
                      ? "#c084fc"
                      : isSelected
                      ? "#fbbf24"
                      : isHighlighted
                      ? "#38f0c8"
                      : up
                      ? "#10b981"
                      : "#475569"
                  }
                  strokeWidth={lk.capturing || isSelected ? 3 : isHighlighted ? 2.6 : 2}
                  strokeDasharray={lk.suspend ? "4 5" : lk.capturing ? "6 4" : undefined}
                />

                {/* Status endpoint dots like GNS3 */}
                <circle
                  cx={posA.x + (posB.x - posA.x) * 0.14}
                  cy={posA.y + (posB.y - posA.y) * 0.14}
                  r="3.2"
                  fill={!lk.suspend && nodeA.status === "started" ? "#34d399" : "#f43f5e"}
                />
                <circle
                  cx={posB.x + (posA.x - posB.x) * 0.14}
                  cy={posB.y + (posA.y - posB.y) * 0.14}
                  r="3.2"
                  fill={!lk.suspend && nodeB.status === "started" ? "#34d399" : "#f43f5e"}
                />

                {lk.suspend && (
                  <g transform={`translate(${(posA.x + posB.x) / 2}, ${(posA.y + posB.y) / 2})`}>
                    <rect x="-11" y="-8" width="22" height="16" rx="4" fill="#4c0519" stroke="#f43f5e" strokeWidth="1.2" />
                    <text x="0" y="3" textAnchor="middle" fill="#fda4af" fontSize="8" fontFamily="monospace" fontWeight="bold">
                      ||
                    </text>
                  </g>
                )}

                {!lk.suspend && lk.capturing && (
                  <g transform={`translate(${(posA.x + posB.x) / 2}, ${(posA.y + posB.y) / 2})`}>
                    <circle r="8" fill="#4c0519" stroke="#f43f5e" strokeWidth="1.5" />
                    <circle r="3.5" fill="#fb7185" className="animate-pulse" />
                  </g>
                )}

                {!lk.suspend && !lk.capturing && filterSummary && (
                  <g transform={`translate(${(posA.x + posB.x) / 2}, ${(posA.y + posB.y) / 2})`}>
                    <rect
                      x={-(filterSummary.length * 3.1 + 8)}
                      y="-8"
                      width={filterSummary.length * 6.2 + 16}
                      height="15"
                      rx="4"
                      fill="#1e1b4b"
                      stroke="#c084fc"
                      strokeWidth="1"
                    />
                    <text x="0" y="2" textAnchor="middle" fill="#e9d5ff" fontSize="8" fontFamily="monospace" fontWeight="bold">
                      {filterSummary}
                    </text>
                  </g>
                )}

                {showInterfaceLabels && (
                  <>
                    <rect
                      x={pAx - pillWA / 2}
                      y={pAy - 9}
                      width={pillWA}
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
                      fill="#e2e8f0"
                      fontSize="8.5"
                      fontFamily="monospace"
                    >
                      {labelA}
                    </text>

                    <rect
                      x={pBx - pillWB / 2}
                      y={pBy - 9}
                      width={pillWB}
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
                      fill="#e2e8f0"
                      fontSize="8.5"
                      fontFamily="monospace"
                    >
                      {labelB}
                    </text>
                  </>
                )}
              </g>
            );
          })}

          {/* Nodes (ordered by z) */}
          {sortedNodes.map((node) => {
            const pos = effectiveNodePos(node);
            const meta = getNodeVisualMeta(node);
            const glyphKind = classifyDeviceKind(
              `${node.symbol || ""} ${node.nodeType} ${node.category || ""} ${node.name}`
            );
            const isRunning = node.status === "started";
            const isSelected = selectedSet.has(node.nodeId);
            const isHovered = hoveredNodeId === node.nodeId;
            const isWireSource = pendingCable?.sourceNode.nodeId === node.nodeId;

            return (
              <g
                key={node.nodeId}
                transform={`translate(${pos.x}, ${pos.y})`}
                className={
                  node.locked
                    ? "cursor-pointer"
                    : toolMode === "select"
                    ? "cursor-move"
                    : "cursor-pointer"
                }
                onMouseEnter={() => setHoveredNodeId(node.nodeId)}
                onMouseLeave={() => setHoveredNodeId(null)}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setNodeMenu(null);
                  setLinkMenu(null);
                  setDrawingMenu(null);

                  if (toolMode === "connect") {
                    const popup = getRelativePopupCoords(e.clientX, e.clientY, 290, 260);
                    setPortPicker({ node, screenX: popup.x, screenY: popup.y });
                    return;
                  }

                  onSelectLink(null);

                  if (e.ctrlKey || e.shiftKey) {
                    const exists = selectedSet.has(node.nodeId);
                    const next = exists
                      ? selectedNodeIds.filter((id) => id !== node.nodeId)
                      : [...selectedNodeIds, node.nodeId];
                    onSelectNodes(next);
                    return;
                  }

                  // Regular click: if node isn't part of multi-selection, select only this node
                  let activeIds = selectedNodeIds;
                  if (!selectedSet.has(node.nodeId)) {
                    activeIds = [node.nodeId];
                    onSelectNodes(activeIds);
                  }

                  if (toolMode === "select" && e.button === 0 && !node.locked) {
                    const pt = clientToSvg(e.clientX, e.clientY);
                    const origins: Record<string, { x: number; y: number }> = {};
                    for (const id of activeIds) {
                      const nd = nodeMap.get(id);
                      if (nd && !nd.locked) {
                        origins[id] = { x: nd.x, y: nd.y };
                      }
                    }
                    if (Object.keys(origins).length > 0) {
                      setDraggingGroup({
                        startSvgX: pt.x,
                        startSvgY: pt.y,
                        dx: 0,
                        dy: 0,
                        moved: false,
                        origins,
                      });
                    }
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
                  if (!selectedSet.has(node.nodeId)) {
                    onSelectNodes([node.nodeId]);
                  }
                  const posMenu = getRelativePopupCoords(e.clientX, e.clientY, 250, 320);
                  setLinkMenu(null);
                  setDrawingMenu(null);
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
                    stroke={isWireSource ? "#fbbf24" : isSelected ? "#38f0c8" : meta.color}
                    strokeWidth={isSelected || isWireSource ? 2.4 : 1.5}
                    strokeDasharray={isSelected && selectedNodeIds.length > 1 ? "5 3" : undefined}
                    filter="url(#studio-glow)"
                  />
                )}

                <rect
                  x="-48"
                  y="-38"
                  width="96"
                  height="76"
                  rx="12"
                  fill="#0b1322"
                  stroke={isSelected ? "#ffffff" : isRunning ? meta.color : "#334155"}
                  strokeWidth={isSelected ? 2.2 : 1.5}
                />

                {/* Top pill badge + Lock + Status LED */}
                <rect x="-41" y="-32" width="30" height="12" rx="4" fill={`${meta.color}22`} />
                <text
                  x="-26"
                  y="-23.5"
                  textAnchor="middle"
                  fill={meta.color}
                  fontSize="7"
                  fontFamily="monospace"
                  fontWeight="700"
                >
                  {meta.badge}
                </text>

                {node.locked && (
                  <g
                    transform="translate(19, -27)"
                    stroke="#fbbf24"
                    strokeWidth="1.25"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-label="Nodo fijado"
                  >
                    <rect x="-3.5" y="-1" width="7" height="5.2" rx="1.2" fill="#451a03" />
                    <path d="M-2 -1v-1.8a2 2 0 0 1 4 0V-1" />
                  </g>
                )}

                <circle
                  cx="36"
                  cy="-26"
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

                <NetworkNodeGlyph kind={glyphKind} color={meta.color} x={0} y={-10} scale={0.95} />

                <text
                  x="0"
                  y="14"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="11"
                  fontWeight="bold"
                  fontFamily="sans-serif"
                >
                  {node.name.slice(0, 12)}
                </text>

                <text
                  x="0"
                  y="28"
                  textAnchor="middle"
                  fill={node.consolePort ? "#38f0c8" : "#94a3b8"}
                  fontSize="8"
                  fontFamily="monospace"
                >
                  {node.consolePort
                    ? `:${node.consolePort} · ${node.ports.filter((p) => p.linkId).length}/${node.ports.length}p`
                    : `${node.ports.filter((p) => p.linkId).length}/${node.ports.length} puertos`}
                </text>
              </g>
            );
          })}

          {/* Marquee Box Selection Overlay */}
          {marquee && (
            <rect
              x={Math.min(marquee.startX, marquee.currX)}
              y={Math.min(marquee.startY, marquee.currY)}
              width={Math.abs(marquee.currX - marquee.startX)}
              height={Math.abs(marquee.currY - marquee.startY)}
              fill="rgba(56, 240, 200, 0.1)"
              stroke="#38f0c8"
              strokeWidth="1.5"
              strokeDasharray="5 4"
              pointerEvents="none"
            />
          )}
        </svg>

        {/* Empty Canvas Hint */}
        {nodes.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
            <div className="rounded-2xl border border-dashed border-slate-700/80 bg-[#070b14]/80 px-6 py-5 max-w-md space-y-1.5 backdrop-blur-sm">
              <div className="text-sm font-bold text-white">Lienzo GNS3 Listo</div>
              <p className="text-xs text-slate-400">
                Arrastra cualquier equipo desde el panel izquierdo hacia aquí (o haz clic en <strong>+ Añadir</strong>) para construir tu topología en vivo.
              </p>
            </div>
          </div>
        )}

        {/* Interactive Cable Port Picker Popover (Real Equipment Interface Names) */}
        {portPicker && (
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ left: portPicker.screenX, top: portPicker.screenY }}
            className="ns-popover-surface absolute z-40 w-72 rounded-xl border border-signal/40 bg-[#0a101d]/95 shadow-2xl backdrop-blur-md overflow-hidden text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-800 bg-[#060911] px-3 py-2">
              <span className="font-mono font-bold text-white truncate">
                {pendingCable ? `Conectar a ${portPicker.node.name}` : `Origen: ${portPicker.node.name}`}
              </span>
              <button type="button" onClick={() => setPortPicker(null)} aria-label="Cerrar selector de puerto" className="text-slate-400 hover:text-white">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="max-h-56 overflow-y-auto p-1.5 space-y-1">
              {portPicker.node.ports.length === 0 ? (
                <div className="p-2 text-[11px] text-slate-400">
                  Este dispositivo no reporta puertos configurados.
                </div>
              ) : (
                portPicker.node.ports.map((pt) => {
                  const busy = !!pt.linkId;
                  const sameNode = pendingCable?.sourceNode.nodeId === portPicker.node.nodeId;
                  const disabled = busy || sameNode;
                  const showAlias = pt.shortName && pt.shortName !== pt.name;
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
                          onConnectPorts(pendingCable.sourceNode, pendingCable.sourcePort, portPicker.node, pt);
                          setPendingCable(null);
                          setPortPicker(null);
                        }
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 font-mono text-[11px] transition ${
                        disabled
                          ? "opacity-45 cursor-not-allowed bg-slate-900/60 text-slate-400"
                          : "bg-[#05080f] text-slate-200 hover:bg-signal/15 hover:text-signal"
                      }`}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <span className={`h-2 w-2 rounded-full shrink-0 ${busy ? "bg-rose-400" : "bg-emerald-400"}`} />
                        <span className="truncate font-semibold">{pt.name}</span>
                        {showAlias && <span className="text-[9px] text-slate-400 shrink-0">({pt.shortName})</span>}
                      </span>
                      <span className="text-[10px] text-slate-400 truncate max-w-[100px] shrink-0">
                        {busy ? `→ ${pt.peerNodeName}:${pt.peerPortName}` : pt.linkType || "Libre"}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Inline Note / Shape Creator & Editor */}
        {drawingInput && (
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              if (drawingInput.editingDrawingId) {
                onUpdateDrawing(drawingInput.editingDrawingId, {
                  kind: drawingInput.kind,
                  text: drawingInput.text.trim(),
                  width: drawingInput.width,
                  height: drawingInput.height,
                  fill: drawingInput.fill,
                  stroke: drawingInput.stroke,
                });
              } else {
                onAddDrawing({
                  kind: drawingInput.kind,
                  text: drawingInput.text.trim(),
                  x: drawingInput.svgX,
                  y: drawingInput.svgY,
                  width: drawingInput.width,
                  height: drawingInput.height,
                  fill: drawingInput.fill,
                  stroke: drawingInput.stroke,
                });
              }
              setDrawingInput(null);
            }}
            style={{ left: drawingInput.screenX, top: drawingInput.screenY }}
            className="ns-popover-surface absolute z-40 w-72 rounded-xl border border-signal/40 bg-[#0a101d]/95 p-3 shadow-2xl space-y-2 text-xs"
          >
            <div className="font-mono text-[10px] font-bold text-signal uppercase">
              {drawingInput.editingDrawingId ? "Editar" : "Añadir"} {drawingInput.kind} en ({drawingInput.svgX}, {drawingInput.svgY})
            </div>
            {drawingInput.kind !== "line" && (
              <div>
                <label htmlFor="canvas-drawing-text" className="block text-[10px] font-mono text-slate-400 mb-0.5">
                  Texto / Etiqueta
                </label>
                <input
                  id="canvas-drawing-text"
                  autoFocus
                  value={drawingInput.text}
                  onChange={(e) => setDrawingInput((p) => (p ? { ...p, text: e.target.value } : null))}
                  placeholder="Texto / etiqueta (ej. Área 0 · VLAN 10)"
                  className="noc-input noc-input-sm font-mono"
                />
              </div>
            )}
            {(drawingInput.kind === "rect" || drawingInput.kind === "ellipse" || drawingInput.kind === "line") && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="canvas-drawing-width" className="text-[10px] font-mono text-slate-400">Ancho (px)</label>
                  <input
                    id="canvas-drawing-width"
                    type="number"
                    min={40}
                    max={800}
                    step={10}
                    value={drawingInput.width}
                    onChange={(e) =>
                      setDrawingInput((p) => (p ? { ...p, width: Number(e.target.value) || 180 } : null))
                    }
                    className="noc-input noc-input-sm font-mono"
                  />
                </div>
                {drawingInput.kind !== "line" && (
                  <div>
                    <label htmlFor="canvas-drawing-height" className="text-[10px] font-mono text-slate-400">Alto (px)</label>
                    <input
                      id="canvas-drawing-height"
                      type="number"
                      min={40}
                      max={600}
                      step={10}
                      value={drawingInput.height}
                      onChange={(e) =>
                        setDrawingInput((p) => (p ? { ...p, height: Number(e.target.value) || 120 } : null))
                      }
                      className="noc-input noc-input-sm font-mono"
                    />
                  </div>
                )}
              </div>
            )}
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[10px] text-slate-400">Color:</span>
              {["#38f0c8", "#38bdf8", "#fbbf24", "#f87171", "#a78bfa", "#34d399"].map((clr) => (
                <button
                  key={clr}
                  type="button"
                  aria-label={`Color ${clr}`}
                  onClick={() =>
                    setDrawingInput((p) => (p ? { ...p, stroke: clr, fill: `${clr}1c` } : null))
                  }
                  className={`h-4 w-4 rounded-full border ${
                    drawingInput.stroke === clr ? "border-white scale-110" : "border-slate-700"
                  }`}
                  style={{ backgroundColor: clr }}
                />
              ))}
            </div>
            <div className="flex justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setDrawingInput(null)}
                className="rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] text-slate-300"
              >
                Cancelar
              </button>
              <button type="submit" className="rounded-lg bg-signal px-3 py-1 text-[11px] font-bold text-ink-950">
                {drawingInput.editingDrawingId ? "Guardar" : "Insertar"}
              </button>
            </div>
          </form>
        )}

        {/* Node Right-Click Context Menu */}
        {nodeMenu && activeNodeMenu && (
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ left: nodeMenu.x, top: nodeMenu.y }}
            className="ns-popover-surface absolute z-40 w-64 rounded-xl border border-slate-700 bg-[#0a101d]/95 shadow-2xl backdrop-blur-md overflow-hidden text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-800 bg-[#060911] px-3.5 py-2.5">
              <span className="font-mono font-bold text-white truncate">
                {selectedNodeIds.length > 1
                  ? `${selectedNodeIds.length} Nodos Seleccionados`
                  : activeNodeMenu.name}
              </span>
              {selectedNodeIds.length <= 1 && activeNodeMenu.consolePort && (
                <span className="font-mono text-[10px] text-signal">:{activeNodeMenu.consolePort}</span>
              )}
            </div>

            {selectedNodeIds.length > 1 ? (
              <div className="p-1.5 space-y-0.5">
                <button
                  onClick={() => {
                    onBatchNodeAction(selectedNodeIds, "start");
                    setNodeMenu(null);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-emerald-300 hover:bg-emerald-500/15"
                >
                  <Play className="h-3.5 w-3.5" /> Iniciar ({selectedNodeIds.length})
                </button>
                <button
                  onClick={() => {
                    onBatchNodeAction(selectedNodeIds, "suspend");
                    setNodeMenu(null);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-amber-300 hover:bg-amber-500/15"
                >
                  <Pause className="h-3.5 w-3.5" /> Suspender ({selectedNodeIds.length})
                </button>
                <button
                  onClick={() => {
                    onBatchNodeAction(selectedNodeIds, "reload");
                    setNodeMenu(null);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-amber-300 hover:bg-amber-500/15"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reiniciar ({selectedNodeIds.length})
                </button>
                <button
                  onClick={() => {
                    onBatchNodeAction(selectedNodeIds, "stop");
                    setNodeMenu(null);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-rose-300 hover:bg-rose-500/15"
                >
                  <Square className="h-3.5 w-3.5" /> Detener ({selectedNodeIds.length})
                </button>
                <div className="my-1 border-t border-slate-800" />
                <button
                  onClick={() => {
                    onBatchNodeAction(selectedNodeIds, "duplicate");
                    setNodeMenu(null);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-sky-300 hover:bg-sky-500/15"
                >
                  <CopyPlus className="h-3.5 w-3.5" /> Duplicar Selección
                </button>
                <button
                  onClick={() => {
                    onBatchNodeAction(selectedNodeIds, "align_h");
                    setNodeMenu(null);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-slate-200 hover:bg-slate-800/70"
                >
                  <AlignHorizontalJustifyCenter className="h-3.5 w-3.5 text-slate-400" /> Alinear Horizontalmente
                </button>
                <button
                  onClick={() => {
                    onBatchNodeAction(selectedNodeIds, "align_v");
                    setNodeMenu(null);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-slate-200 hover:bg-slate-800/70"
                >
                  <AlignVerticalJustifyCenter className="h-3.5 w-3.5 text-slate-400" /> Alinear Verticalmente
                </button>
                <button
                  onClick={() => {
                    onBatchNodeAction(selectedNodeIds, "distribute_h");
                    setNodeMenu(null);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-slate-200 hover:bg-slate-800/70"
                >
                  Distribuir Equitativamente
                </button>
                <div className="my-1 border-t border-slate-800" />
                <button
                  onClick={() => {
                    onBatchNodeAction(selectedNodeIds, "delete");
                    setNodeMenu(null);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-semibold text-rose-400 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Eliminar ({selectedNodeIds.length}) Nodos
                </button>
              </div>
            ) : (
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
                    {activeNodeMenu.auxPort && (
                      <button
                        onClick={() => {
                          launchExternalConsole({
                            host: gns3Host,
                            port: activeNodeMenu.auxPort!,
                            consoleType: "telnet",
                            nodeName: `${activeNodeMenu.name}-AUX`,
                          });
                          setNodeMenu(null);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-sky-300 hover:bg-sky-500/15"
                      >
                        <Terminal className="h-3.5 w-3.5" /> Consola Auxiliar (AUX :{activeNodeMenu.auxPort})
                      </button>
                    )}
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
                    type="button"
                    onClick={async () => {
                      const ok = await copyToClipboard(`telnet ${gns3Host} ${activeNodeMenu.consolePort}`);
                      if (!ok) {
                        notifyToast("No se pudo copiar el comando", "error", 2200);
                        return;
                      }
                      setCopiedTelnet(true);
                      notifyToast("Comando telnet copiado", "info", 1800);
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
                    <Settings2 className="h-3.5 w-3.5" /> Configurar Nodo, Puertos y Símbolo...
                  </button>
                )}
                <button
                  onClick={() => {
                    onNodeAction(activeNodeMenu, "duplicate");
                    setNodeMenu(null);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-sky-300 hover:bg-sky-500/15"
                >
                  <CopyPlus className="h-3.5 w-3.5" /> Duplicar Nodo
                </button>
                <div className="grid grid-cols-3 gap-1 px-1 py-0.5">
                  <button
                    onClick={() => {
                      onNodeAction(activeNodeMenu, activeNodeMenu.locked ? "unlock" : "lock");
                      setNodeMenu(null);
                    }}
                    className="flex items-center justify-center gap-1 rounded border border-slate-700 py-1 text-[10px] text-slate-300 hover:text-white"
                    title={activeNodeMenu.locked ? "Desbloquear posición" : "Bloquear posición"}
                  >
                    {activeNodeMenu.locked ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                    {activeNodeMenu.locked ? "Soltar" : "Fijar"}
                  </button>
                  <button
                    onClick={() => {
                      onNodeAction(activeNodeMenu, "raise");
                      setNodeMenu(null);
                    }}
                    className="flex items-center justify-center gap-1 rounded border border-slate-700 py-1 text-[10px] text-slate-300 hover:text-white"
                    title="Traer al frente (Capa +1)"
                  >
                    <ArrowUp className="h-3 w-3" /> +Capa
                  </button>
                  <button
                    onClick={() => {
                      onNodeAction(activeNodeMenu, "lower");
                      setNodeMenu(null);
                    }}
                    className="flex items-center justify-center gap-1 rounded border border-slate-700 py-1 text-[10px] text-slate-300 hover:text-white"
                    title="Enviar atrás (Capa -1)"
                  >
                    <ArrowDown className="h-3 w-3" /> -Capa
                  </button>
                </div>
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
            )}
          </div>
        )}

        {/* Link Right-Click Context Menu */}
        {linkMenu && activeLinkMenu && (
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ left: linkMenu.x, top: linkMenu.y }}
            className="ns-popover-surface absolute z-40 w-64 rounded-xl border border-slate-700 bg-[#0a101d]/95 shadow-2xl backdrop-blur-md overflow-hidden text-xs"
          >
            <div className="border-b border-slate-800 bg-[#060911] px-3 py-2 font-mono text-[11px] font-bold text-white truncate">
              {activeLinkMenu.a}:{activeLinkMenu.aPortName || activeLinkMenu.aPortLabel} ↔ {activeLinkMenu.b}:{activeLinkMenu.bPortName || activeLinkMenu.bPortLabel}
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
              <button
                onClick={() => {
                  onLinkAction(activeLinkMenu, "suspend_toggle");
                  setLinkMenu(null);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-amber-300 hover:bg-amber-500/15"
              >
                {activeLinkMenu.suspend ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                {activeLinkMenu.suspend ? "Reanudar Enlace (Up)" : "Suspender Enlace (Down)"}
              </button>
              <button
                onClick={() => {
                  onLinkAction(activeLinkMenu, "configure_filters");
                  setLinkMenu(null);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-purple-300 hover:bg-purple-500/15"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" /> Filtros de Paquetes (Delay/Loss)...
              </button>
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

        {/* Drawing Right-Click Context Menu */}
        {drawingMenu && activeDrawingMenu && (
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ left: drawingMenu.x, top: drawingMenu.y }}
            className="ns-popover-surface absolute z-40 w-52 rounded-xl border border-slate-700 bg-[#0a101d]/95 shadow-2xl backdrop-blur-md overflow-hidden text-xs p-1.5 space-y-0.5"
          >
            <button
              type="button"
              onClick={() => {
                openEditDrawingPopover(activeDrawingMenu);
                setDrawingMenu(null);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-signal hover:bg-signal/15 font-semibold"
            >
              <Pencil className="h-3.5 w-3.5" /> Editar dibujo
            </button>
            <button
              onClick={() => {
                onUpdateDrawing(activeDrawingMenu.drawingId, { z: (activeDrawingMenu.z ?? 1) + 1 });
                setDrawingMenu(null);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-slate-200 hover:bg-slate-800"
            >
              <ArrowUp className="h-3.5 w-3.5" /> Traer al Frente (+Capa)
            </button>
            <button
              onClick={() => {
                onUpdateDrawing(activeDrawingMenu.drawingId, { z: Math.max(-5, (activeDrawingMenu.z ?? 1) - 1) });
                setDrawingMenu(null);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-slate-200 hover:bg-slate-800"
            >
              <ArrowDown className="h-3.5 w-3.5" /> Enviar Atrás (-Capa)
            </button>
            <button
              onClick={() => {
                onUpdateDrawing(activeDrawingMenu.drawingId, { locked: !activeDrawingMenu.locked });
                setDrawingMenu(null);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-amber-300 hover:bg-amber-500/15"
            >
              {activeDrawingMenu.locked ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              {activeDrawingMenu.locked ? "Desbloquear Dibujo" : "Bloquear Dibujo"}
            </button>
            <button
              onClick={() => {
                onDeleteDrawing(activeDrawingMenu.drawingId);
                setDrawingMenu(null);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-semibold text-rose-400 hover:bg-rose-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" /> Eliminar Dibujo
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

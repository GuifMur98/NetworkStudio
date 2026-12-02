"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Box,
  Cable,
  Check,
  CheckSquare,
  Circle,
  Copy,
  CopyPlus,
  Cpu,
  Download,
  ExternalLink,
  FolderPlus,
  Grid,
  Hand,
  HardDrive,
  Layers,
  Lock,
  Minus,
  MonitorUp,
  MousePointer,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Server,
  Settings2,
  Shield,
  SlidersHorizontal,
  Square,
  StickyNote,
  Tag,
  Terminal,
  Trash2,
  Unlock,
  Upload,
  WifiOff,
  X,
} from "lucide-react";
import {
  Gns3StudioCanvas,
  type BatchNodeAction,
  type CanvasToolMode,
  type SingleNodeAction,
  type StudioDrawing,
  type StudioLink,
  type StudioLinkAction,
  type StudioLinkFilters,
  type StudioNode,
} from "@/components/Gns3StudioCanvas";
import { ConsoleTerminalModal, type ConsoleTarget } from "@/components/ConsoleTerminalModal";
import { PacketCapturePanel, type CaptureTarget } from "@/components/PacketCapturePanel";
import { NodeConfigureModal } from "@/components/NodeConfigureModal";
import { LinkFiltersModal } from "@/components/LinkFiltersModal";
import { launchExternalConsole } from "@/lib/external-console";
import type {
  CatalogTemplateItem,
  MappedNodePort,
  UnregisteredImageItem,
} from "@/lib/gns3-catalog";
import type { LabDevice, LabLink } from "@/lib/content";

interface Gns3ProjectMeta {
  project_id: string;
  name: string;
  status: "opened" | "closed";
  isCurriculum?: boolean;
}

interface SavedTopology {
  id: number;
  slug: string;
  title: string;
  devices: LabDevice[];
  links: LabLink[];
  updatedAt?: string;
}

const STARTER_PRESETS = [
  {
    id: "ccna-free-3r",
    title: "3 Routers OSPF (Triángulo)",
    description: "Topología de 3 routers Cisco IOSv interconectados en anillo L3.",
    badges: ["3x vios-l3", "OSPF", "MPLS"],
  },
  {
    id: "ccna-free-2s-2p",
    title: "2 Switches L2 + 2 VPCS",
    description: "Topología de switching con doble enlace trunk y hosts finales.",
    badges: ["2x vios-l2", "2x VPCS", "STP/VLAN"],
  },
  {
    id: "sec-free-fgt-cisco",
    title: "FortiGate + Cisco + Linux",
    description: "Laboratorio híbrido de seguridad perimetral NGFW + router + servidor.",
    badges: ["FortiGate", "vios-l3", "Linux"],
  },
  {
    id: "ccnp-free-bgp-mpls",
    title: "CCNP Core BGP & L2",
    description: "2 Core L3 + 2 Distribución L2 listos para BGP, HSRP o VRF.",
    badges: ["2x CORE L3", "2x DIST L2", "Enterprise"],
  },
];

const FALLBACK_OFFLINE_CATALOG: CatalogTemplateItem[] = [
  { templateId: "offline-vios-l3", name: "vios-l3", templateType: "qemu", category: "router", builtin: false, available: true, adapters: 4, ram: 1024, consoleType: "telnet", defaultNameFormat: "{name}-{0}" },
  { templateId: "offline-vios-l2", name: "vios-l2", templateType: "qemu", category: "switch", builtin: false, available: true, adapters: 8, ram: 1024, consoleType: "telnet", defaultNameFormat: "{name}-{0}" },
  { templateId: "offline-fortigate", name: "fortigate", templateType: "qemu", category: "firewall", builtin: false, available: true, adapters: 4, ram: 2048, consoleType: "telnet", defaultNameFormat: "{name}-{0}" },
  { templateId: "offline-asav", name: "asav", templateType: "qemu", category: "firewall", builtin: false, available: true, adapters: 4, ram: 2048, consoleType: "telnet", defaultNameFormat: "{name}-{0}" },
  { templateId: "offline-linux", name: "noble-linux", templateType: "qemu", category: "guest", builtin: false, available: true, adapters: 1, ram: 1024, consoleType: "telnet", defaultNameFormat: "{name}-{0}" },
  { templateId: "offline-vpcs", name: "VPCS", templateType: "vpcs", category: "guest", builtin: true, available: true, adapters: 1, consoleType: "telnet", defaultNameFormat: "PC{0}" },
  { templateId: "offline-sw", name: "Ethernet switch", templateType: "ethernet_switch", category: "switch", builtin: true, available: true, adapters: 8, defaultNameFormat: "Switch{0}" },
  { templateId: "offline-nat", name: "NAT", templateType: "nat", category: "guest", builtin: true, available: true, adapters: 1, defaultNameFormat: "NAT{0}" },
];

export default function SandboxPage() {
  // Server & Catalog state
  const [gns3Online, setGns3Online] = useState<boolean>(true);
  const [gns3Version, setGns3Version] = useState<string>("");
  const [gns3Host, setGns3Host] = useState<string>("localhost");
  const [catalog, setCatalog] = useState<CatalogTemplateItem[]>([]);
  const [unregisteredImages, setUnregisteredImages] = useState<UnregisteredImageItem[]>([]);
  const [projects, setProjects] = useState<Gns3ProjectMeta[]>([]);
  const [savedTopologies, setSavedTopologies] = useState<SavedTopology[]>([]);

  // Active Project Workspace State
  const [activeProjectId, setActiveProjectId] = useState<string>("");
  const [activeProjectName, setActiveProjectName] = useState<string>("Sin proyecto activo");
  const [webProjectUrl, setWebProjectUrl] = useState<string>("#");
  const [nodes, setNodes] = useState<StudioNode[]>([]);
  const [links, setLinks] = useState<StudioLink[]>([]);
  const [drawings, setDrawings] = useState<StudioDrawing[]>([]);

  // Toolbars & UI State
  const [toolMode, setToolMode] = useState<CanvasToolMode>("select");
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [showInterfaceLabels, setShowInterfaceLabels] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<"all" | "router" | "switch" | "firewall" | "guest">("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedNodeIds, setSelectedNodeIds] = useState<string[]>([]);
  const [selectedLinkId, setSelectedLinkId] = useState<string | null>(null);
  const [rightTab, setRightTab] = useState<"inspector" | "consoles" | "saved">("inspector");
  const [computes, setComputes] = useState<
    { computeId: string; name: string; connected: boolean; cpuUsage: number | null; memoryUsage: number | null }[]
  >([]);

  // Modals & Busy Flags
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [showNewProjectModal, setShowNewProjectModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");
  const [showPresetsModal, setShowPresetsModal] = useState(false);
  const [showImagesModal, setShowImagesModal] = useState(false);
  const [registeringImg, setRegisteringImg] = useState<string | null>(null);
  const [copiedPort, setCopiedPort] = useState<number | null>(null);

  // Console, Configure, Filters & PCAP Modals
  const [consoleTarget, setConsoleTarget] = useState<ConsoleTarget | null>(null);
  const [captureTarget, setCaptureTarget] = useState<CaptureTarget | null>(null);
  const [configNodeId, setConfigNodeId] = useState<string | null>(null);
  const [filterLinkId, setFilterLinkId] = useState<string | null>(null);

  // Node Rename / Edit form
  const [editNodeName, setEditNodeName] = useState("");
  const [editNodeRam, setEditNodeRam] = useState<string>("");
  const [editNodeAdapters, setEditNodeAdapters] = useState<string>("");
  const [editNodeConsole, setEditNodeConsole] = useState<string>("telnet");

  const showToast = (msg: string) => {
    setNoticeMsg(msg);
    setTimeout(() => setNoticeMsg((prev) => (prev === msg ? null : prev)), 3200);
  };

  const loadSavedTopologies = useCallback(async () => {
    try {
      const res = await fetch("/api/sandbox");
      const data = await res.json();
      if (Array.isArray(data.topologies)) setSavedTopologies(data.topologies);
    } catch {}
  }, []);

  const loadCatalogAndProjects = useCallback(async (preferredProjectId?: string) => {
    try {
      const [catRes, projRes] = await Promise.all([
        fetch("/api/gns3/catalog"),
        fetch("/api/gns3/projects"),
      ]);
      const catData = await catRes.json();
      const projData = await projRes.json();

      const online = !!catData.online && !!projData.online;
      setGns3Online(online);
      setGns3Version(catData.version || projData.version || "");

      if (online) {
        setCatalog(Array.isArray(catData.catalog) ? catData.catalog : []);
        setUnregisteredImages(
          Array.isArray(catData.unregisteredImages) ? catData.unregisteredImages : []
        );
        const list: Gns3ProjectMeta[] = Array.isArray(projData.projects) ? projData.projects : [];
        setProjects(list);

        const targetId =
          preferredProjectId && list.some((p) => p.project_id === preferredProjectId)
            ? preferredProjectId
            : list.find((p) => !p.isCurriculum && p.status === "opened")?.project_id ||
              list.find((p) => !p.isCurriculum)?.project_id ||
              list[0]?.project_id ||
              "";

        if (targetId) {
          await openProjectSnapshot(targetId);
        } else {
          setActiveProjectId("");
          setActiveProjectName("Sin proyectos en GNS3");
          setNodes([]);
          setLinks([]);
          setDrawings([]);
        }
      } else {
        setCatalog(FALLBACK_OFFLINE_CATALOG);
        setUnregisteredImages([]);
        setProjects([]);
      }
    } catch (e: any) {
      setGns3Online(false);
      setCatalog(FALLBACK_OFFLINE_CATALOG);
      setErrorMsg(e.message || "Error consultando servidor GNS3");
    }
  }, []);

  const openProjectSnapshot = async (projectId: string) => {
    try {
      const res = await fetch(`/api/gns3/projects?projectId=${encodeURIComponent(projectId)}`);
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "No se pudo abrir el proyecto");
      if (Array.isArray(data.projects)) setProjects(data.projects);
      if (Array.isArray(data.computes)) setComputes(data.computes);
      const snap = data.snapshot;
      if (snap) {
        setActiveProjectId(snap.projectId);
        setActiveProjectName(snap.projectName);
        setGns3Host(snap.gns3Host || "localhost");
        setWebProjectUrl(snap.webProjectUrl || "#");
        setNodes(snap.devices || []);
        setLinks(snap.links || []);
        setDrawings(snap.drawings || []);
      }
    } catch (e: any) {
      setErrorMsg(e.message);
    }
  };

  useEffect(() => {
    loadCatalogAndProjects();
    loadSavedTopologies();
  }, [loadCatalogAndProjects, loadSavedTopologies]);

  const selectedNodes = useMemo(
    () => nodes.filter((n) => selectedNodeIds.includes(n.nodeId)),
    [nodes, selectedNodeIds]
  );

  const selectedNode = useMemo(
    () => (selectedNodes.length === 1 ? selectedNodes[0] : null),
    [selectedNodes]
  );

  const selectedLink = useMemo(
    () => links.find((l) => l.linkId === selectedLinkId) || null,
    [links, selectedLinkId]
  );

  const filterModalLink = useMemo(
    () => links.find((l) => l.linkId === filterLinkId) || null,
    [links, filterLinkId]
  );

  useEffect(() => {
    if (selectedNode) {
      setEditNodeName(selectedNode.name);
      setEditNodeRam(selectedNode.ram ? String(selectedNode.ram) : "");
      setEditNodeAdapters(selectedNode.adapters ? String(selectedNode.adapters) : "");
      setEditNodeConsole(selectedNode.consoleType || "telnet");
    }
  }, [selectedNode]);

  const ensureActiveProject = async (): Promise<string | null> => {
    if (activeProjectId) return activeProjectId;
    if (!gns3Online) return null;
    const defaultName = `studio-${new Date().toISOString().slice(11, 16).replace(":", "")}`;
    const res = await fetch("/api/gns3/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create", name: defaultName }),
    });
    const data = await res.json();
    if (!res.ok || data.error) throw new Error(data.error || "No se pudo crear proyecto");
    const pid = data.project.project_id;
    await openProjectSnapshot(pid);
    return pid;
  };

  // Place node onto live GNS3 project (or offline draft)
  const handleAddTemplateAt = async (tpl: CatalogTemplateItem, x = 0, y = 0) => {
    if (!tpl.available) {
      setErrorMsg(tpl.missingReason || `La imagen de "${tpl.name}" no está instalada en GNS3.`);
      return;
    }

    if (!gns3Online) {
      // Offline draft mode
      const idx = nodes.length + 1;
      const prefix = tpl.name.slice(0, 6).toUpperCase();
      const draftId = `draft-${Date.now()}-${idx}`;
      const ports: MappedNodePort[] = Array.from({ length: Math.max(1, tpl.adapters || 4) }, (_, i) => ({
        logicalIndex: i,
        adapterNumber: tpl.templateType === "qemu" ? i : 0,
        portNumber: tpl.templateType === "qemu" ? 0 : i,
        name: `e${i}`,
        shortName: `e${i}`,
      }));
      setNodes((prev) => [
        ...prev,
        {
          nodeId: draftId,
          name: `${prefix}-${idx}`,
          status: "stopped",
          nodeType: tpl.templateType,
          category: tpl.category,
          x,
          y,
          ports,
        },
      ]);
      setSelectedNodeIds([draftId]);
      return;
    }

    setBusyAction(`Añadiendo ${tpl.name}...`);
    setErrorMsg(null);
    try {
      const pid = await ensureActiveProject();
      if (!pid) return;
      const res = await fetch("/api/gns3/studio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_node",
          projectId: pid,
          templateId: tpl.templateId,
          x,
          y,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "Error añadiendo nodo");
      await openProjectSnapshot(pid);
      if (data.node?.node_id) setSelectedNodeIds([data.node.node_id]);
      showToast(`Nodo "${data.node?.name || tpl.name}" añadido en (${x}, ${y}).`);
    } catch (e: any) {
      setErrorMsg(e.message);
    } finally {
      setBusyAction(null);
    }
  };

  const handleDropTemplateId = async (templateId: string, x: number, y: number) => {
    const tpl = catalog.find((c) => c.templateId === templateId);
    if (tpl) {
      await handleAddTemplateAt(tpl, x, y);
    }
  };

  const handleMoveNodes = async (updates: { nodeId: string; x: number; y: number }[]) => {
    if (updates.length === 0) return;
    const updMap = new Map(updates.map((u) => [u.nodeId, u]));
    setNodes((prev) =>
      prev.map((n) => {
        const u = updMap.get(n.nodeId);
        return u ? { ...n, x: u.x, y: u.y } : n;
      })
    );
    const persistList = updates.filter((u) => !u.nodeId.startsWith("draft-"));
    if (!gns3Online || !activeProjectId || persistList.length === 0) return;
    try {
      await fetch("/api/gns3/studio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "move_nodes",
          projectId: activeProjectId,
          updates: persistList,
        }),
      });
    } catch {}
  };

  const handleConnectPorts = async (
    aNode: StudioNode,
    aPort: MappedNodePort,
    bNode: StudioNode,
    bPort: MappedNodePort
  ) => {
    if (!gns3Online || !activeProjectId) {
      const linkId = `draft-lk-${Date.now()}`;
      setLinks((prev) => [
        ...prev,
        {
          linkId,
          a: aNode.name,
          aNodeId: aNode.nodeId,
          aPort: aPort.logicalIndex,
          aPortLabel: aPort.shortName,
          b: bNode.name,
          bNodeId: bNode.nodeId,
          bPort: bPort.logicalIndex,
          bPortLabel: bPort.shortName,
        },
      ]);
      return;
    }

    setBusyAction("Conectando interfaz...");
    setErrorMsg(null);
    try {
      const res = await fetch("/api/gns3/studio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_link",
          projectId: activeProjectId,
          nodeAId: aNode.nodeId,
          adapterA: aPort.adapterNumber,
          portA: aPort.portNumber,
          nodeBId: bNode.nodeId,
          adapterB: bPort.adapterNumber,
          portB: bPort.portNumber,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "No se pudo crear enlace");
      await openProjectSnapshot(activeProjectId);
      showToast(`Enlace conectado: ${aNode.name}:${aPort.shortName} ↔ ${bNode.name}:${bPort.shortName}`);
    } catch (e: any) {
      setErrorMsg(e.message);
    } finally {
      setBusyAction(null);
    }
  };

  const handleNodeAction = async (node: StudioNode, action: SingleNodeAction) => {
    if (!gns3Online || !activeProjectId) {
      if (action === "delete") {
        setNodes((prev) => prev.filter((n) => n.nodeId !== node.nodeId));
        setLinks((prev) => prev.filter((l) => l.aNodeId !== node.nodeId && l.bNodeId !== node.nodeId));
        setSelectedNodeIds((prev) => prev.filter((id) => id !== node.nodeId));
      }
      return;
    }

    setBusyAction(`${action.toUpperCase()} ${node.name}...`);
    setErrorMsg(null);
    try {
      if (action === "delete") {
        const res = await fetch("/api/gns3/studio", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "delete_node", projectId: activeProjectId, nodeId: node.nodeId }),
        });
        const d = await res.json();
        if (!res.ok || d.error) throw new Error(d.error);
        setSelectedNodeIds((prev) => prev.filter((id) => id !== node.nodeId));
        await openProjectSnapshot(activeProjectId);
        showToast(`Nodo "${node.name}" eliminado.`);
      } else if (action === "duplicate") {
        const res = await fetch("/api/gns3/studio", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "duplicate_node", projectId: activeProjectId, nodeId: node.nodeId }),
        });
        const d = await res.json();
        if (!res.ok || d.error) throw new Error(d.error);
        await openProjectSnapshot(activeProjectId);
        showToast(`Nodo "${node.name}" duplicado.`);
      } else if (action === "lock" || action === "unlock" || action === "raise" || action === "lower") {
        const patch: Record<string, any> =
          action === "lock"
            ? { locked: true }
            : action === "unlock"
            ? { locked: false }
            : action === "raise"
            ? { z: (node.z ?? 1) + 1 }
            : { z: Math.max(-5, (node.z ?? 1) - 1) };
        const res = await fetch("/api/gns3/studio", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "update_node", projectId: activeProjectId, nodeId: node.nodeId, ...patch }),
        });
        const d = await res.json();
        if (!res.ok || d.error) throw new Error(d.error);
        await openProjectSnapshot(activeProjectId);
      } else {
        const res = await fetch("/api/gns3/node", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ projectId: activeProjectId, nodeId: node.nodeId, action }),
        });
        const d = await res.json();
        if (!res.ok || d.error) throw new Error(d.error);
        await openProjectSnapshot(activeProjectId);
      }
    } catch (e: any) {
      setErrorMsg(e.message);
    } finally {
      setBusyAction(null);
    }
  };

  const handleBatchNodeAction = async (nodeIds: string[], action: BatchNodeAction) => {
    if (nodeIds.length === 0) return;

    if (action === "delete" && nodeIds.length > 1) {
      if (!window.confirm(`¿Eliminar los ${nodeIds.length} nodos seleccionados de GNS3?`)) return;
    }

    if (action === "align_h" || action === "align_v" || action === "distribute_h") {
      const targets = nodes.filter((n) => nodeIds.includes(n.nodeId) && !n.locked);
      if (targets.length < 2) return;
      let updates: { nodeId: string; x: number; y: number }[] = [];
      if (action === "align_h") {
        const avgY = Math.round(targets.reduce((acc, n) => acc + n.y, 0) / targets.length / 20) * 20;
        updates = targets.map((n) => ({ nodeId: n.nodeId, x: n.x, y: avgY }));
      } else if (action === "align_v") {
        const avgX = Math.round(targets.reduce((acc, n) => acc + n.x, 0) / targets.length / 20) * 20;
        updates = targets.map((n) => ({ nodeId: n.nodeId, x: avgX, y: n.y }));
      } else {
        const sorted = [...targets].sort((a, b) => a.x - b.x);
        const startX = sorted[0].x;
        const avgY = Math.round(sorted.reduce((acc, n) => acc + n.y, 0) / sorted.length / 20) * 20;
        updates = sorted.map((n, idx) => ({ nodeId: n.nodeId, x: startX + idx * 160, y: avgY }));
      }
      await handleMoveNodes(updates);
      showToast(`Alineación aplicada a ${updates.length} nodos.`);
      return;
    }

    if (!gns3Online || !activeProjectId) {
      if (action === "delete") {
        const delSet = new Set(nodeIds);
        setNodes((prev) => prev.filter((n) => !delSet.has(n.nodeId)));
        setLinks((prev) => prev.filter((l) => !delSet.has(l.aNodeId) && !delSet.has(l.bNodeId)));
        setSelectedNodeIds([]);
      }
      return;
    }

    setBusyAction(`Ejecutando ${action} en ${nodeIds.length} nodos...`);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/gns3/studio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: action === "duplicate" ? "duplicate_node" : "batch_node_action",
          projectId: activeProjectId,
          nodeIds,
          nodeAction: action,
        }),
      });
      const d = await res.json();
      if (!res.ok || d.error) throw new Error(d.error);
      if (action === "delete") setSelectedNodeIds([]);
      await openProjectSnapshot(activeProjectId);
      showToast(`Acción "${action}" aplicada a ${nodeIds.length} nodos.`);
    } catch (e: any) {
      setErrorMsg(e.message);
    } finally {
      setBusyAction(null);
    }
  };

  const handleLinkAction = async (link: StudioLink, action: StudioLinkAction) => {
    if (action === "configure_filters") {
      setFilterLinkId(link.linkId);
      return;
    }

    if (!activeProjectId) {
      if (action === "delete") {
        setLinks((prev) => prev.filter((l) => l.linkId !== link.linkId));
      }
      return;
    }

    const label = `${link.a} (${link.aPortName || link.aPortLabel}) ↔ ${link.b} (${link.bPortName || link.bPortLabel})`;

    if (action === "open_capture") {
      setCaptureTarget({ projectId: activeProjectId, linkId: link.linkId, label, capturing: !!link.capturing });
      return;
    }

    setBusyAction(
      action === "delete"
        ? "Eliminando enlace..."
        : action === "suspend_toggle"
        ? "Actualizando estado de enlace..."
        : "Actualizando captura..."
    );
    setErrorMsg(null);
    try {
      if (action === "delete") {
        const res = await fetch("/api/gns3/studio", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "delete_link", projectId: activeProjectId, linkId: link.linkId }),
        });
        const d = await res.json();
        if (!res.ok || d.error) throw new Error(d.error);
        if (selectedLinkId === link.linkId) setSelectedLinkId(null);
        await openProjectSnapshot(activeProjectId);
        showToast("Enlace eliminado.");
      } else if (action === "suspend_toggle") {
        const res = await fetch("/api/gns3/studio", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "update_link",
            projectId: activeProjectId,
            linkId: link.linkId,
            suspend: !link.suspend,
          }),
        });
        const d = await res.json();
        if (!res.ok || d.error) throw new Error(d.error);
        await openProjectSnapshot(activeProjectId);
        showToast(link.suspend ? "Enlace reanudado (Up)." : "Enlace suspendido (Link Down).");
      } else {
        const res = await fetch("/api/gns3/capture", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            projectId: activeProjectId,
            linkId: link.linkId,
            action: action === "start_capture" ? "start" : "stop",
          }),
        });
        const d = await res.json();
        if (!res.ok || d.error) throw new Error(d.error);
        await openProjectSnapshot(activeProjectId);
        if (action === "start_capture") {
          setCaptureTarget({ projectId: activeProjectId, linkId: link.linkId, label, capturing: true });
        } else {
          setCaptureTarget((prev) => (prev && prev.linkId === link.linkId ? { ...prev, capturing: false } : prev));
        }
      }
    } catch (e: any) {
      setErrorMsg(e.message);
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveLinkFilters = async (
    linkId: string,
    payload: { suspend?: boolean; filters?: StudioLinkFilters }
  ) => {
    if (!activeProjectId || !gns3Online) return;
    setBusyAction("Aplicando filtros de enlace...");
    setErrorMsg(null);
    try {
      const res = await fetch("/api/gns3/studio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_link",
          projectId: activeProjectId,
          linkId,
          ...payload,
        }),
      });
      const d = await res.json();
      if (!res.ok || d.error) throw new Error(d.error || "Error aplicando filtros al enlace");
      await openProjectSnapshot(activeProjectId);
      showToast("Filtros y estado del enlace aplicados en GNS3.");
    } finally {
      setBusyAction(null);
    }
  };

  const handleOpenConsole = async (node: StudioNode) => {
    if (!gns3Online || !activeProjectId) {
      setErrorMsg("Conecta primero el servidor GNS3 para abrir consola Telnet.");
      return;
    }
    let current = node;
    if (current.status !== "started") {
      await handleNodeAction(current, "start");
      const res = await fetch(`/api/gns3/projects?projectId=${encodeURIComponent(activeProjectId)}`);
      const d = await res.json();
      const updated = (d.snapshot?.devices || []).find((x: StudioNode) => x.nodeId === node.nodeId);
      if (updated) current = updated;
    }
    if (!current.consolePort) {
      setErrorMsg(`El dispositivo ${current.name} no tiene puerto Telnet asignado.`);
      return;
    }
    setConsoleTarget({
      deviceName: current.name,
      template: current.nodeType || "node",
      consolePort: current.consolePort,
      consoleType: current.consoleType,
      gns3Host,
      webConsoleUrl: current.webConsoleUrl,
      sessionKey: `${activeProjectId}:${current.nodeId}`,
    });
  };

  const handleSaveNodeConfigModal = async (
    nodeId: string,
    payload: {
      name: string;
      consoleType: string;
      consoleAutoStart: boolean;
      symbol?: string;
      locked?: boolean;
      z?: number;
      x: number;
      y: number;
      customAdapters?: any[];
      properties?: Record<string, any>;
    }
  ) => {
    if (!activeProjectId || !gns3Online) return;
    setBusyAction(`Guardando configuración de ${payload.name}...`);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/gns3/studio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_node",
          projectId: activeProjectId,
          nodeId,
          ...payload,
        }),
      });
      const d = await res.json();
      if (!res.ok || d.error) throw new Error(d.error || "Error actualizando nodo en GNS3");
      await openProjectSnapshot(activeProjectId);
      showToast(`Configuración de "${payload.name}" aplicada en GNS3.`);
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveNodeInspector = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedNode || !activeProjectId || !gns3Online) return;
    setBusyAction(`Actualizando ${selectedNode.name}...`);
    setErrorMsg(null);
    try {
      const properties: Record<string, any> = {};
      if (selectedNode.status !== "started") {
        if (editNodeRam && Number(editNodeRam) >= 64) properties.ram = Number(editNodeRam);
        if (editNodeAdapters && Number(editNodeAdapters) >= 1) {
          properties.adapters = Math.min(16, Number(editNodeAdapters));
        }
      }
      const res = await fetch("/api/gns3/studio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_node",
          projectId: activeProjectId,
          nodeId: selectedNode.nodeId,
          name: editNodeName.trim() || selectedNode.name,
          consoleType: selectedNode.status !== "started" ? editNodeConsole : undefined,
          properties: Object.keys(properties).length > 0 ? properties : undefined,
        }),
      });
      const d = await res.json();
      if (!res.ok || d.error) throw new Error(d.error);
      await openProjectSnapshot(activeProjectId);
      showToast(`Propiedades de "${editNodeName.trim() || selectedNode.name}" guardadas.`);
    } catch (e: any) {
      setErrorMsg(e.message);
    } finally {
      setBusyAction(null);
    }
  };

  const handleGlobalPower = async (action: "start_all" | "stop_all" | "suspend_all" | "reload_all") => {
    if (!activeProjectId || !gns3Online) return;
    const labels: Record<typeof action, string> = {
      start_all: "Encendiendo topología...",
      stop_all: "Apagando topología...",
      suspend_all: "Suspendiendo nodos...",
      reload_all: "Reiniciando nodos...",
    };
    const doneMsgs: Record<typeof action, string> = {
      start_all: "Todos los nodos iniciados.",
      stop_all: "Todos los nodos detenidos.",
      suspend_all: "Todos los nodos suspendidos.",
      reload_all: "Todos los nodos reiniciados.",
    };
    setBusyAction(labels[action]);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/gns3/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, projectId: activeProjectId }),
      });
      const d = await res.json();
      if (!res.ok || d.error) throw new Error(d.error);
      await openProjectSnapshot(activeProjectId);
      showToast(doneMsgs[action]);
    } catch (e: any) {
      setErrorMsg(e.message);
    } finally {
      setBusyAction(null);
    }
  };

  const handleDuplicateProject = async () => {
    if (!activeProjectId || !gns3Online) return;
    const suggested = `${activeProjectName}-copia`;
    const newName = window.prompt("Nombre para el proyecto clonado:", suggested);
    if (!newName || !newName.trim()) return;
    setBusyAction("Clonando proyecto...");
    setErrorMsg(null);
    try {
      const res = await fetch("/api/gns3/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "duplicate", projectId: activeProjectId, name: newName.trim() }),
      });
      const d = await res.json();
      if (!res.ok || d.error) throw new Error(d.error);
      await loadCatalogAndProjects(d.project.project_id);
      showToast(`Proyecto clonado como "${d.project.name}".`);
    } catch (e: any) {
      setErrorMsg(e.message);
    } finally {
      setBusyAction(null);
    }
  };

  const handleImportProjectFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !gns3Online) return;
    setBusyAction(`Importando ${file.name}...`);
    setErrorMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/gns3/projects", { method: "POST", body: fd });
      const d = await res.json();
      if (!res.ok || d.error) throw new Error(d.error || "Error importando .gns3project");
      await loadCatalogAndProjects(d.project.project_id);
      showToast(`Proyecto "${d.project.name}" importado en GNS3.`);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setBusyAction(null);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newProjectName.trim();
    if (!clean) return;
    setBusyAction("Creando proyecto...");
    setErrorMsg(null);
    try {
      const res = await fetch("/api/gns3/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create", name: clean }),
      });
      const d = await res.json();
      if (!res.ok || d.error) throw new Error(d.error);
      setShowNewProjectModal(false);
      setNewProjectName("");
      await loadCatalogAndProjects(d.project.project_id);
      showToast(`Proyecto "${d.project.name}" creado y abierto.`);
    } catch (e: any) {
      setErrorMsg(e.message);
    } finally {
      setBusyAction(null);
    }
  };

  const handleLaunchPreset = async (presetId: string) => {
    setBusyAction("Desplegando plantilla...");
    setErrorMsg(null);
    try {
      const res = await fetch("/api/gns3/deploy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sandboxPreset: presetId, action: "start" }),
      });
      const d = await res.json();
      if (!res.ok || d.error) throw new Error(d.error);
      setShowPresetsModal(false);
      await loadCatalogAndProjects(d.projectId);
      showToast(`Plantilla "${presetId}" iniciada en GNS3.`);
    } catch (e: any) {
      setErrorMsg(e.message);
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteProject = async () => {
    if (!activeProjectId) return;
    const currentMeta = projects.find((p) => p.project_id === activeProjectId);
    const msg = currentMeta?.isCurriculum
      ? `Este es un proyecto de laboratorio del currículo (${activeProjectName}). ¿Seguro que deseas eliminarlo de GNS3?`
      : `¿Eliminar permanentemente el proyecto "${activeProjectName}" del servidor GNS3?`;
    if (!window.confirm(msg)) return;

    setBusyAction("Eliminando proyecto...");
    try {
      const url = `/api/gns3/projects?projectId=${encodeURIComponent(activeProjectId)}${
        currentMeta?.isCurriculum ? "&confirmCurriculum=1" : ""
      }`;
      const res = await fetch(url, { method: "DELETE" });
      const d = await res.json();
      if (!res.ok || d.error) throw new Error(d.error);
      setSelectedNodeIds([]);
      setSelectedLinkId(null);
      await loadCatalogAndProjects();
      showToast(`Proyecto "${activeProjectName}" eliminado.`);
    } catch (e: any) {
      setErrorMsg(e.message);
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveSnapshotToSqlite = async () => {
    if (nodes.length === 0) {
      setErrorMsg("Añade al menos un nodo antes de guardar un snapshot.");
      return;
    }
    setBusyAction("Guardando en SQLite...");
    try {
      const devicesSpec: LabDevice[] = nodes.map((n) => ({
        name: n.name,
        template: n.nodeType === "qemu" && n.diskImage ? guessTemplateSlugFromNode(n, catalog) : n.nodeType === "ethernet_switch" ? "Ethernet switch" : n.nodeType === "vpcs" ? "vpcs" : n.name,
        x: n.x,
        y: n.y,
      }));
      const linksSpec: LabLink[] = links.map((l) => ({
        a: l.a,
        aPort: l.aPort,
        b: l.b,
        bPort: l.bPort,
      }));
      const res = await fetch("/api/sandbox", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: activeProjectName,
          title: activeProjectName || `Snapshot ${new Date().toLocaleTimeString()}`,
          devices: devicesSpec,
          links: linksSpec,
        }),
      });
      const d = await res.json();
      if (!res.ok || d.error) throw new Error(d.error);
      await loadSavedTopologies();
      showToast(`Snapshot "${d.topology.title}" guardado en SQLite.`);
    } catch (e: any) {
      setErrorMsg(e.message);
    } finally {
      setBusyAction(null);
    }
  };

  const handleLoadSavedSnapshot = async (topo: SavedTopology) => {
    setBusyAction(`Desplegando ${topo.title}...`);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/gns3/deploy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sandboxSlug: topo.slug,
          customDevices: topo.devices,
          customLinks: topo.links,
          action: "start",
        }),
      });
      const d = await res.json();
      if (!res.ok || d.error) throw new Error(d.error);
      await loadCatalogAndProjects(d.projectId);
      showToast(`Topología "${topo.title}" cargada en GNS3.`);
    } catch (e: any) {
      setErrorMsg(e.message);
    } finally {
      setBusyAction(null);
    }
  };

  const handleRegisterImageTemplate = async (img: UnregisteredImageItem) => {
    setRegisteringImg(img.filename);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/gns3/catalog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: img.filename,
          name: img.suggestedName,
          category: img.suggestedCategory,
          ram: img.suggestedRam,
          adapters: img.suggestedAdapters,
          consoleType: img.consoleType,
          symbol: img.symbol,
        }),
      });
      const d = await res.json();
      if (!res.ok || d.error) throw new Error(d.error);
      await loadCatalogAndProjects(activeProjectId || undefined);
      setShowImagesModal(false);
      showToast(`Plantilla "${d.template?.name || img.suggestedName}" creada y lista en el Dock.`);
    } catch (e: any) {
      setErrorMsg(e.message);
    } finally {
      setRegisteringImg(null);
    }
  };

  const filteredCatalog = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return catalog.filter((item) => {
      if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.templateType.toLowerCase().includes(q) ||
        (item.diskImage || "").toLowerCase().includes(q)
      );
    });
  }, [catalog, categoryFilter, searchTerm]);

  const consoleTargets: ConsoleTarget[] = useMemo(
    () =>
      nodes
        .filter((n) => !!n.consolePort && n.status === "started")
        .map((n) => ({
          deviceName: n.name,
          template: n.nodeType,
          consolePort: n.consolePort!,
          consoleType: n.consoleType,
          gns3Host,
          webConsoleUrl: n.webConsoleUrl,
          sessionKey: `${activeProjectId}:${n.nodeId}`,
        })),
    [nodes, gns3Host, activeProjectId]
  );

  const configModalNode = useMemo(
    () => nodes.find((n) => n.nodeId === configNodeId) || null,
    [nodes, configNodeId]
  );

  return (
    <div className="mx-auto w-full max-w-[1640px] px-3 sm:px-5 py-4 space-y-3">
      {/* Top Studio Header & Project Toolbar */}
      <div className="noc-panel rounded-2xl p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <div className="inline-flex items-center gap-2 rounded-xl border border-signal/35 bg-signal/10 px-3 py-1.5 font-mono text-xs font-bold text-signal">
              <Box className="h-4 w-4" />
              <span>GNS3 Studio</span>
              {gns3Version && <span className="text-[10px] text-emerald-300">v{gns3Version}</span>}
            </div>

            {gns3Online ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <select
                  value={activeProjectId}
                  onChange={(e) => openProjectSnapshot(e.target.value)}
                  className="rounded-xl border border-slate-700 bg-[#05080f] px-3 py-1.5 font-mono text-xs text-white focus:border-signal focus:outline-none max-w-[240px]"
                  aria-label="Proyecto GNS3 activo"
                >
                  {projects.length === 0 && <option value="">Sin proyectos en GNS3</option>}
                  {projects.map((p) => (
                    <option key={p.project_id} value={p.project_id}>
                      {p.name} {p.isCurriculum ? "(Lab)" : ""}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setShowNewProjectModal(true)}
                  className="inline-flex items-center gap-1 rounded-xl bg-signal px-2.5 py-1.5 text-xs font-bold text-ink-950 hover:bg-signal-dim transition"
                >
                  <FolderPlus className="h-3.5 w-3.5" /> Nuevo
                </button>

                {activeProjectId && (
                  <button
                    type="button"
                    onClick={handleDuplicateProject}
                    disabled={!!busyAction}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-[#05080f] px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-signal hover:text-signal transition"
                    title="Clonar proyecto actual (Guardar Como)"
                  >
                    <CopyPlus className="h-3.5 w-3.5" /> Clonar
                  </button>
                )}

                <label
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-[#05080f] px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-signal hover:text-signal transition cursor-pointer"
                  title="Importar proyecto .gns3project desde PC"
                >
                  <Upload className="h-3.5 w-3.5" /> Importar
                  <input type="file" accept=".gns3project" onChange={handleImportProjectFile} className="hidden" />
                </label>

                <button
                  type="button"
                  onClick={() => setShowPresetsModal(true)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-[#05080f] px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-signal hover:text-signal transition"
                >
                  <Layers className="h-3.5 w-3.5" /> Plantillas Rápidas
                </button>
              </div>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-950/30 px-3 py-1.5 font-mono text-xs text-amber-300">
                <WifiOff className="h-3.5 w-3.5" />
                GNS3 Offline (Modo Borrador Local)
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {gns3Online && computes.length > 0 && computes[0] && (
              <div
                className="hidden 2xl:inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-[#05080f] px-2.5 py-1.5 font-mono text-[10px] text-slate-300"
                title="Uso en tiempo real del servidor GNS3 (Computes)"
              >
                <Cpu className="h-3 w-3 text-signal" />
                <span>{computes[0].name}:</span>
                <span className="text-emerald-300">CPU {computes[0].cpuUsage ?? "-"}%</span>
                <span className="text-sky-300">RAM {computes[0].memoryUsage ?? "-"}%</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleSaveSnapshotToSqlite}
              disabled={nodes.length === 0 || !!busyAction}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 transition disabled:opacity-40"
              title="Guardar copia en SQLite"
            >
              <Save className="h-3.5 w-3.5" /> Guardar
            </button>

            {gns3Online && activeProjectId && (
              <>
                <a
                  href={`/api/gns3/projects?projectId=${encodeURIComponent(activeProjectId)}&export=1`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#05080f] px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-signal hover:text-signal transition"
                  title="Exportar proyecto portable .gns3project"
                >
                  <Download className="h-3.5 w-3.5" /> Exportar
                </a>

                <a
                  href={webProjectUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#05080f] px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-signal hover:text-signal transition"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Web UI
                </a>

                <button
                  type="button"
                  onClick={handleDeleteProject}
                  disabled={!!busyAction}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 transition"
                  title="Eliminar proyecto actual de GNS3"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Second Row: Full GNS3 Drawing Tools, Canvas Options & Power Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex flex-wrap rounded-xl border border-slate-800 bg-[#05080f] p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setToolMode("select")}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 transition ${
                  toolMode === "select" ? "bg-signal text-ink-950 font-bold" : "text-slate-300 hover:text-white"
                }`}
                title="Seleccionar / Caja Múltiple / Arrastrar Nodos"
              >
                <MousePointer className="h-3.5 w-3.5" /> Puntero
              </button>
              <button
                type="button"
                onClick={() => setToolMode("pan")}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 transition ${
                  toolMode === "pan" ? "bg-sky-400 text-ink-950 font-bold" : "text-slate-300 hover:text-white"
                }`}
                title="Desplazar Lienzo (Mano)"
              >
                <Hand className="h-3.5 w-3.5" /> Mano
              </button>
              <button
                type="button"
                onClick={() => setToolMode("connect")}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 transition ${
                  toolMode === "connect" ? "bg-amber-400 text-ink-950 font-bold" : "text-slate-300 hover:text-white"
                }`}
                title="Añadir Enlace entre Interfaces"
              >
                <Cable className="h-3.5 w-3.5" /> Cablear
              </button>
              <button
                type="button"
                onClick={() => setToolMode("note")}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 transition ${
                  toolMode === "note" ? "bg-indigo-400 text-ink-950 font-bold" : "text-slate-300 hover:text-white"
                }`}
                title="Añadir Nota de Texto"
              >
                <StickyNote className="h-3.5 w-3.5" /> Nota
              </button>
              <button
                type="button"
                onClick={() => setToolMode("rect")}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 transition ${
                  toolMode === "rect" ? "bg-indigo-400 text-ink-950 font-bold" : "text-slate-300 hover:text-white"
                }`}
                title="Dibujar Rectángulo / Zona VLAN"
              >
                <Square className="h-3 w-3" /> Zona
              </button>
              <button
                type="button"
                onClick={() => setToolMode("ellipse")}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 transition ${
                  toolMode === "ellipse" ? "bg-indigo-400 text-ink-950 font-bold" : "text-slate-300 hover:text-white"
                }`}
                title="Dibujar Elipse"
              >
                <Circle className="h-3 w-3" /> Elipse
              </button>
              <button
                type="button"
                onClick={() => setToolMode("line")}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 transition ${
                  toolMode === "line" ? "bg-indigo-400 text-ink-950 font-bold" : "text-slate-300 hover:text-white"
                }`}
                title="Dibujar Línea Separadora"
              >
                <Minus className="h-3.5 w-3.5" /> Línea
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowGrid((s) => !s)}
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 font-mono text-[11px] transition ${
                showGrid
                  ? "border-signal/50 bg-signal/15 text-signal"
                  : "border-slate-800 bg-[#05080f] text-slate-400"
              }`}
              title="Mostrar/ocultar cuadrícula de fondo"
            >
              <Grid className="h-3.5 w-3.5" /> Grid
            </button>

            <button
              type="button"
              onClick={() => setSnapToGrid((s) => !s)}
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 font-mono text-[11px] transition ${
                snapToGrid
                  ? "border-emerald-500/45 bg-emerald-500/10 text-emerald-300"
                  : "border-slate-800 bg-[#05080f] text-slate-400"
              }`}
              title="Ajuste magnético a 20px (Snap to Grid)"
            >
              Snap 20px
            </button>

            <button
              type="button"
              onClick={() => setShowInterfaceLabels((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 font-mono text-[11px] transition ${
                showInterfaceLabels
                  ? "border-signal/50 bg-signal/15 text-signal"
                  : "border-slate-800 bg-[#05080f] text-slate-400"
              }`}
              title="Mostrar/ocultar etiquetas reales de interfaces"
            >
              <Tag className="h-3.5 w-3.5" /> Interfaces
            </button>

            {nodes.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setSelectedNodeIds((prev) =>
                    prev.length === nodes.length ? [] : nodes.map((n) => n.nodeId)
                  )
                }
                className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-[#05080f] px-2.5 py-1.5 font-mono text-[11px] text-slate-300 hover:border-signal hover:text-signal transition"
                title="Seleccionar todos / Deseleccionar (Ctrl+A)"
              >
                <CheckSquare className="h-3.5 w-3.5" />{" "}
                {selectedNodeIds.length === nodes.length ? "Deselec." : `Todos (${nodes.length})`}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {busyAction && (
              <span className="font-mono text-[11px] text-signal animate-pulse">
                {busyAction}
              </span>
            )}
            {gns3Online && activeProjectId && (
              <>
                <button
                  type="button"
                  onClick={() => handleGlobalPower("start_all")}
                  disabled={!!busyAction || nodes.length === 0}
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/30 transition disabled:opacity-40"
                >
                  <Play className="h-3.5 w-3.5 fill-current" /> Iniciar
                </button>
                <button
                  type="button"
                  onClick={() => handleGlobalPower("suspend_all")}
                  disabled={!!busyAction || nodes.length === 0}
                  className="inline-flex items-center gap-1 rounded-xl bg-amber-500/10 border border-amber-500/35 px-2.5 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 transition disabled:opacity-40"
                  title="Suspender todos los nodos"
                >
                  <Pause className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleGlobalPower("reload_all")}
                  disabled={!!busyAction || nodes.length === 0}
                  className="inline-flex items-center gap-1 rounded-xl bg-amber-500/10 border border-amber-500/35 px-2.5 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 transition disabled:opacity-40"
                  title="Reiniciar todos los nodos"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleGlobalPower("stop_all")}
                  disabled={!!busyAction || nodes.length === 0}
                  className="inline-flex items-center gap-1 rounded-xl bg-rose-500/15 border border-rose-500/40 px-2.5 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-500/25 transition disabled:opacity-40"
                >
                  <Square className="h-3.5 w-3.5" /> Apagar
                </button>
                {consoleTargets.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setConsoleTarget(consoleTargets[0])}
                    className="inline-flex items-center gap-1 rounded-xl bg-signal/15 border border-signal/40 px-2.5 py-1.5 text-xs font-bold text-signal hover:bg-signal hover:text-ink-950 transition"
                    title="Abrir Consola Multi-Tab para todos los equipos encendidos"
                  >
                    <Terminal className="h-3.5 w-3.5" /> Consolas ({consoleTargets.length})
                  </button>
                )}
              </>
            )}
            <button
              type="button"
              onClick={() => loadCatalogAndProjects(activeProjectId || undefined)}
              disabled={!!busyAction}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-[#05080f] px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-signal hover:text-signal transition"
              title="Sincronizar con GNS3"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${busyAction ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 px-4 py-2.5 text-xs text-rose-300 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0" />
            {errorMsg}
          </span>
          <button onClick={() => setErrorMsg(null)} className="text-rose-400 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {noticeMsg && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/25 px-4 py-2 text-xs text-emerald-300 flex items-center justify-between">
          <span>{noticeMsg}</span>
          <button onClick={() => setNoticeMsg(null)} className="text-emerald-400 hover:text-white">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Main 3-Pane Studio IDE */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 items-start">
        {/* LEFT DOCK: Image-Verified Templates */}
        <div className="xl:col-span-3 noc-panel rounded-2xl p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <Server className="h-4 w-4 text-signal" />
              <span>Dispositivos GNS3 ({catalog.filter((c) => c.available).length}/{catalog.length})</span>
            </div>
            {unregisteredImages.length > 0 && (
              <button
                type="button"
                onClick={() => setShowImagesModal(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-signal/40 bg-signal/15 px-2 py-1 font-mono text-[10px] font-bold text-signal hover:bg-signal/25 transition"
                title="Crear plantillas desde las imágenes QEMU detectadas en GNS3"
              >
                <Plus className="h-3 w-3" /> {unregisteredImages.length} Imágenes
              </button>
            )}
          </div>

          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-500 absolute left-2.5 top-2.5" />
            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filtrar routers, switches, firewalls..."
              className="w-full rounded-xl border border-slate-800 bg-[#05080f] pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-signal focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1 text-[10px] font-mono">
            {(
              [
                { id: "all", label: "Todos" },
                { id: "router", label: "Routers" },
                { id: "switch", label: "Switches" },
                { id: "firewall", label: "Security" },
                { id: "guest", label: "Hosts/NAT" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id)}
                className={`rounded-lg px-2 py-1 transition ${
                  categoryFilter === tab.id
                    ? "bg-signal text-ink-950 font-bold"
                    : "bg-[#05080f] text-slate-400 hover:text-white border border-slate-800"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="max-h-[430px] overflow-y-auto space-y-1.5 pr-1">
            {filteredCatalog.map((tpl) => (
              <div
                key={tpl.templateId}
                draggable={tpl.available}
                onDragStart={(e) => {
                  if (!tpl.available) return;
                  e.dataTransfer.setData("application/gns3-template-id", tpl.templateId);
                  e.dataTransfer.effectAllowed = "copy";
                }}
                title={tpl.missingReason || `Arrastra "${tpl.name}" al lienzo o pulsa + Añadir`}
                className={`rounded-xl border p-2.5 text-xs transition ${
                  tpl.available
                    ? "border-slate-800 bg-[#05080f] hover:border-signal/50 cursor-grab active:cursor-grabbing"
                    : "border-slate-900 bg-[#04070d] opacity-50 cursor-not-allowed"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold text-white truncate">{tpl.name}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold shrink-0 ${
                          tpl.available
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-rose-500/15 text-rose-300"
                        }`}
                      >
                        {tpl.available ? "Listo ✓" : "Sin imagen"}
                      </span>
                    </div>
                    <div className="font-mono text-[10px] text-slate-400 truncate mt-0.5">
                      {tpl.templateType} · {tpl.adapters} puertos{tpl.ram ? ` · ${tpl.ram}MB` : ""}
                    </div>
                  </div>

                  {tpl.available && (
                    <button
                      type="button"
                      onClick={() => {
                        const offset = (nodes.length % 5) * 45 - 90;
                        handleAddTemplateAt(tpl, offset, (Math.floor(nodes.length / 5) % 4) * 50 - 60);
                      }}
                      disabled={!!busyAction}
                      className="rounded-lg border border-signal/40 bg-signal/15 px-2.5 py-1 font-mono text-[10px] font-bold text-signal hover:bg-signal hover:text-ink-950 transition shrink-0"
                    >
                      + Añadir
                    </button>
                  )}
                </div>
                {tpl.diskImage && (
                  <div className="mt-1 truncate font-mono text-[9px] text-slate-500">
                    {tpl.diskImage}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* CENTER CANVAS */}
        <div className="xl:col-span-6">
          <Gns3StudioCanvas
            nodes={nodes}
            links={links}
            drawings={drawings}
            toolMode={toolMode}
            snapToGrid={snapToGrid}
            showGrid={showGrid}
            showInterfaceLabels={showInterfaceLabels}
            selectedNodeIds={selectedNodeIds}
            selectedLinkId={selectedLinkId}
            gns3Host={gns3Host}
            onSelectNodes={setSelectedNodeIds}
            onSelectLink={setSelectedLinkId}
            onMoveNodes={handleMoveNodes}
            onDropTemplate={handleDropTemplateId}
            onConnectPorts={handleConnectPorts}
            onAddDrawing={async (params) => {
              if (!activeProjectId || !gns3Online) {
                setDrawings((prev) => [...prev, { drawingId: `dn-${Date.now()}`, ...params }]);
                return;
              }
              const res = await fetch("/api/gns3/studio", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "add_drawing", projectId: activeProjectId, ...params }),
              });
              if (res.ok) await openProjectSnapshot(activeProjectId);
            }}
            onUpdateDrawing={async (drawingId, payload) => {
              if (!activeProjectId || !gns3Online) {
                setDrawings((prev) =>
                  prev.map((d) => (d.drawingId === drawingId ? { ...d, ...payload } : d))
                );
                return;
              }
              await fetch("/api/gns3/studio", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  action: "update_drawing",
                  projectId: activeProjectId,
                  drawingId,
                  ...payload,
                }),
              });
              await openProjectSnapshot(activeProjectId);
            }}
            onDeleteDrawing={async (drawingId) => {
              if (!activeProjectId || !gns3Online) {
                setDrawings((prev) => prev.filter((d) => d.drawingId !== drawingId));
                return;
              }
              await fetch("/api/gns3/studio", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "delete_drawing", projectId: activeProjectId, drawingId }),
              });
              await openProjectSnapshot(activeProjectId);
            }}
            onOpenConsole={handleOpenConsole}
            onConfigureNode={(node) => setConfigNodeId(node.nodeId)}
            onNodeAction={handleNodeAction}
            onBatchNodeAction={handleBatchNodeAction}
            onLinkAction={handleLinkAction}
          />
        </div>

        {/* RIGHT PANEL: Inspector + Consoles + Saved Topologies */}
        <div className="xl:col-span-3 noc-panel rounded-2xl p-3.5 space-y-3">
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-800 bg-[#05080f] p-1 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setRightTab("inspector")}
              className={`rounded-lg py-1.5 transition ${
                rightTab === "inspector" ? "bg-signal text-ink-950 font-bold" : "text-slate-400 hover:text-white"
              }`}
            >
              Inspector
            </button>
            <button
              type="button"
              onClick={() => setRightTab("consoles")}
              className={`rounded-lg py-1.5 transition ${
                rightTab === "consoles" ? "bg-signal text-ink-950 font-bold" : "text-slate-400 hover:text-white"
              }`}
            >
              Consolas ({consoleTargets.length})
            </button>
            <button
              type="button"
              onClick={() => setRightTab("saved")}
              className={`rounded-lg py-1.5 transition ${
                rightTab === "saved" ? "bg-signal text-ink-950 font-bold" : "text-slate-400 hover:text-white"
              }`}
            >
              Guardadas ({savedTopologies.length})
            </button>
          </div>

          {rightTab === "inspector" && (
            <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1 text-xs">
              {selectedNodes.length > 1 ? (
                <div className="space-y-3 rounded-xl border border-signal/35 bg-[#05080f] p-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="font-mono font-bold text-signal">
                      Selección Múltiple ({selectedNodes.length} nodos)
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedNodeIds([])}
                      className="text-[10px] font-mono text-slate-400 hover:text-white"
                    >
                      Limpiar
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
                    <button
                      type="button"
                      onClick={() => handleBatchNodeAction(selectedNodeIds, "start")}
                      className="inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-500/15 border border-emerald-500/40 py-1.5 font-bold text-emerald-300"
                    >
                      <Play className="h-3 w-3" /> Iniciar ({selectedNodes.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBatchNodeAction(selectedNodeIds, "stop")}
                      className="inline-flex items-center justify-center gap-1 rounded-lg bg-rose-500/15 border border-rose-500/40 py-1.5 font-bold text-rose-300"
                    >
                      <Square className="h-3 w-3" /> Detener ({selectedNodes.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBatchNodeAction(selectedNodeIds, "suspend")}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-amber-500/35 bg-amber-500/10 py-1.5 text-amber-300"
                    >
                      <Pause className="h-3 w-3" /> Suspender
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBatchNodeAction(selectedNodeIds, "duplicate")}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-sky-500/35 bg-sky-500/10 py-1.5 text-sky-300"
                    >
                      <CopyPlus className="h-3 w-3" /> Duplicar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBatchNodeAction(selectedNodeIds, "align_h")}
                      className="rounded-lg border border-slate-700 bg-ink-900 py-1.5 text-slate-200 hover:border-signal"
                    >
                      Alinear Horizontal
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBatchNodeAction(selectedNodeIds, "align_v")}
                      className="rounded-lg border border-slate-700 bg-ink-900 py-1.5 text-slate-200 hover:border-signal"
                    >
                      Alinear Vertical
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBatchNodeAction(selectedNodeIds, "distribute_h")}
                      className="col-span-2 rounded-lg border border-slate-700 bg-ink-900 py-1.5 text-slate-200 hover:border-signal"
                    >
                      Distribuir Equitativamente en Fila
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBatchNodeAction(selectedNodeIds, "lock")}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-700 bg-ink-900 py-1.5 text-slate-300"
                    >
                      <Lock className="h-3 w-3" /> Fijar Todos
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBatchNodeAction(selectedNodeIds, "unlock")}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-700 bg-ink-900 py-1.5 text-slate-300"
                    >
                      <Unlock className="h-3 w-3" /> Soltar Todos
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBatchNodeAction(selectedNodeIds, "delete")}
                      className="col-span-2 inline-flex items-center justify-center gap-1 rounded-lg border border-rose-500/40 bg-rose-950/60 py-1.5 font-bold text-rose-300 hover:bg-rose-500/25"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Eliminar Selección ({selectedNodes.length})
                    </button>
                  </div>
                  <div className="space-y-1 pt-1">
                    {selectedNodes.map((n) => (
                      <div
                        key={n.nodeId}
                        className="flex items-center justify-between rounded-lg border border-slate-800 bg-ink-900 px-2.5 py-1 font-mono text-[10px]"
                      >
                        <span className="font-bold text-white truncate">{n.name}</span>
                        <span className={n.status === "started" ? "text-emerald-300" : "text-slate-400"}>
                          {n.status} · ({n.x}, {n.y})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : selectedNode ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <div>
                      <div className="font-mono font-bold text-white text-sm">{selectedNode.name}</div>
                      <div className="font-mono text-[10px] text-slate-400">
                        {selectedNode.nodeType} · ({selectedNode.x}, {selectedNode.y})
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                        selectedNode.status === "started"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-rose-500/20 text-rose-300"
                      }`}
                    >
                      {selectedNode.status}
                    </span>
                  </div>

                  {/* Quick node controls */}
                  <div className="flex flex-wrap gap-1.5">
                    {selectedNode.status === "started" ? (
                      <>
                        {selectedNode.consolePort && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleOpenConsole(selectedNode)}
                              className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-signal px-2.5 py-1.5 font-bold text-ink-950 hover:bg-signal-dim"
                            >
                              <Terminal className="h-3.5 w-3.5" /> Consola
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                launchExternalConsole({
                                  host: gns3Host,
                                  port: selectedNode.consolePort!,
                                  consoleType: selectedNode.consoleType,
                                  nodeName: selectedNode.name,
                                })
                              }
                              className="inline-flex items-center justify-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-1.5 font-bold text-sky-300 hover:bg-sky-500/20"
                              title="Lanzar Consola Externa (PuTTY / Cliente configurado)"
                            >
                              <MonitorUp className="h-3.5 w-3.5" /> PuTTY
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => handleNodeAction(selectedNode, "reload")}
                          className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-amber-300"
                          title="Reload"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleNodeAction(selectedNode, "suspend")}
                          className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-amber-300"
                          title="Suspender"
                        >
                          <Pause className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleNodeAction(selectedNode, "stop")}
                          className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-rose-300"
                          title="Detener"
                        >
                          <Square className="h-3.5 w-3.5" />
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleNodeAction(selectedNode, "start")}
                        className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 py-1.5 font-bold text-emerald-300"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" /> Iniciar Nodo
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleNodeAction(selectedNode, "delete")}
                      className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-rose-400 hover:bg-rose-500/20"
                      title="Eliminar Nodo"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Full GNS3 Configure Modal Trigger */}
                  <button
                    type="button"
                    onClick={() => setConfigNodeId(selectedNode.nodeId)}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-signal/35 bg-signal/10 px-3 py-2 font-mono text-[11px] font-bold text-signal hover:bg-signal hover:text-ink-950 transition"
                  >
                    <Settings2 className="h-3.5 w-3.5" />
                    Configurar Nodo, Puertos & Avanzado (GNS3)...
                  </button>

                  {/* Properties Edit Form */}
                  <form onSubmit={handleSaveNodeInspector} className="space-y-2 rounded-xl border border-slate-800 bg-[#05080f] p-3">
                    <div className="font-mono text-[10px] uppercase text-slate-400 flex items-center gap-1">
                      <Cpu className="h-3 w-3 text-signal" /> Propiedades del Nodo
                    </div>
                    <div>
                      <label className="font-mono text-[10px] text-slate-400">Hostname / Nombre</label>
                      <input
                        value={editNodeName}
                        onChange={(e) => setEditNodeName(e.target.value)}
                        className="mt-0.5 w-full rounded-lg border border-slate-700 bg-ink-900 px-2.5 py-1.5 font-mono text-xs text-white"
                      />
                    </div>
                    {selectedNode.nodeType === "qemu" && (
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="font-mono text-[10px] text-slate-400">RAM (MB)</label>
                          <input
                            type="number"
                            disabled={selectedNode.status === "started"}
                            value={editNodeRam}
                            onChange={(e) => setEditNodeRam(e.target.value)}
                            className="mt-0.5 w-full rounded-lg border border-slate-700 bg-ink-900 px-2.5 py-1.5 font-mono text-xs text-white disabled:opacity-50"
                          />
                        </div>
                        <div>
                          <label className="font-mono text-[10px] text-slate-400">Adaptadores</label>
                          <input
                            type="number"
                            min={1}
                            max={16}
                            disabled={selectedNode.status === "started"}
                            value={editNodeAdapters}
                            onChange={(e) => setEditNodeAdapters(e.target.value)}
                            className="mt-0.5 w-full rounded-lg border border-slate-700 bg-ink-900 px-2.5 py-1.5 font-mono text-xs text-white disabled:opacity-50"
                          />
                        </div>
                      </div>
                    )}
                    <button
                      type="submit"
                      disabled={!!busyAction || !gns3Online}
                      className="w-full rounded-lg border border-signal/40 bg-signal/15 py-1.5 font-bold text-signal hover:bg-signal/25 transition"
                    >
                      Aplicar Cambios
                    </button>
                  </form>

                  {/* Real Node Ports Table */}
                  <div className="space-y-1.5">
                    <div className="font-mono text-[10px] uppercase text-slate-400">
                      Interfaces Reales ({selectedNode.ports.length})
                    </div>
                    <div className="space-y-1">
                      {selectedNode.ports.map((p) => (
                        <div
                          key={`${p.adapterNumber}-${p.portNumber}`}
                          className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#05080f] px-2.5 py-1.5 font-mono text-[11px]"
                        >
                          <span className="flex items-center gap-1.5 text-slate-200 min-w-0">
                            <span
                              className={`h-2 w-2 rounded-full shrink-0 ${
                                p.linkSuspended
                                  ? "bg-amber-400"
                                  : p.linkId
                                  ? "bg-emerald-400"
                                  : "bg-slate-600"
                              }`}
                            />
                            <span className="truncate font-semibold">{p.name}</span>
                            {p.shortName && p.shortName !== p.name && (
                              <span className="text-[9px] text-slate-500 shrink-0">({p.shortName})</span>
                            )}
                          </span>
                          {p.linkId ? (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="text-[10px] text-signal truncate max-w-[115px]" title={`Conectado a ${p.peerNodeName}:${p.peerPortName}`}>
                                → {p.peerNodeName}:{p.peerPortName}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const lk = links.find((x) => x.linkId === p.linkId);
                                  if (lk) handleLinkAction(lk, "delete");
                                }}
                                className="text-rose-400 hover:text-rose-300"
                                title="Desconectar cable"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-[10px] text-slate-500">Libre</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : selectedLink ? (
                <div className="space-y-3 rounded-xl border border-slate-800 bg-[#05080f] p-3">
                  <div className="font-mono font-bold text-white">
                    {selectedLink.a}:{selectedLink.aPortName || selectedLink.aPortLabel} ↔ {selectedLink.b}:{selectedLink.bPortName || selectedLink.bPortLabel}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        handleLinkAction(
                          selectedLink,
                          selectedLink.capturing ? "open_capture" : "start_capture"
                        )
                      }
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-signal/40 bg-signal/15 py-1.5 font-bold text-signal"
                    >
                      <Activity className="h-3.5 w-3.5" />
                      {selectedLink.capturing ? "Ver Captura PCAP Live" : "Iniciar Captura Wireshark"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLinkAction(selectedLink, "suspend_toggle")}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 py-1.5 font-bold text-amber-300"
                    >
                      {selectedLink.suspend ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                      {selectedLink.suspend ? "Reanudar Enlace (Up)" : "Suspender Enlace (Down)"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLinkAction(selectedLink, "configure_filters")}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-purple-500/40 bg-purple-500/10 py-1.5 font-bold text-purple-300"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" /> Filtros de Paquetes (Delay / Loss / BPF)...
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLinkAction(selectedLink, "delete")}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 py-1.5 font-bold text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Desconectar Enlace
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-slate-400 space-y-1.5">
                  <Shield className="h-5 w-5 text-signal mx-auto opacity-80" />
                  <div className="font-semibold text-white">Inspector de Topología</div>
                  <p className="text-[11px]">
                    Haz clic en cualquier dispositivo o enlace del lienzo para editar sus propiedades, ver interfaces reales o iniciar capturas PCAP.
                  </p>
                </div>
              )}
            </div>
          )}

          {rightTab === "consoles" && (
            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1 text-xs">
              {nodes.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-slate-500">
                  No hay dispositivos en el proyecto activo.
                </div>
              ) : (
                nodes.map((n) => (
                  <div
                    key={n.nodeId}
                    className="rounded-xl border border-slate-800 bg-[#05080f] p-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-mono font-bold text-white">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            n.status === "started" ? "bg-emerald-400 animate-pulse" : "bg-rose-400"
                          }`}
                        />
                        <span className="truncate">{n.name}</span>
                      </div>
                      <div className="font-mono text-[10px] text-slate-400">
                        {n.consolePort ? `Telnet :${n.consolePort}` : "Sin consola"}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {n.consolePort && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(`telnet ${gns3Host} ${n.consolePort}`);
                              setCopiedPort(n.consolePort!);
                              setTimeout(() => setCopiedPort(null), 1500);
                            }}
                            className="rounded-lg border border-slate-700 p-1.5 text-slate-400 hover:text-signal"
                            title="Copiar telnet"
                          >
                            {copiedPort === n.consolePort ? (
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              launchExternalConsole({
                                host: gns3Host,
                                port: n.consolePort!,
                                consoleType: n.consoleType,
                                nodeName: n.name,
                              })
                            }
                            className="rounded-lg border border-sky-500/40 bg-sky-500/10 px-2 py-1 text-[11px] font-bold text-sky-300 hover:bg-sky-500/20 transition inline-flex items-center gap-1"
                            title="Abrir en PuTTY / Cliente externo"
                          >
                            <MonitorUp className="h-3 w-3" /> PuTTY
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenConsole(n)}
                            className="rounded-lg bg-signal/15 border border-signal/40 px-2.5 py-1 text-[11px] font-bold text-signal hover:bg-signal hover:text-ink-950 transition"
                          >
                            Abrir
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {rightTab === "saved" && (
            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1 text-xs">
              {savedTopologies.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-slate-500">
                  Aún no has guardado snapshots en SQLite. Pulsa <strong>Guardar</strong> en la barra superior.
                </div>
              ) : (
                savedTopologies.map((t) => (
                  <div
                    key={t.slug}
                    className="rounded-xl border border-slate-800 bg-[#05080f] p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-white">{t.title}</div>
                        <div className="font-mono text-[10px] text-slate-400">
                          {t.devices.length} nodos · {t.links.length} enlaces
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/sandbox?slug=${encodeURIComponent(t.slug)}`, { method: "DELETE" });
                          loadSavedTopologies();
                        }}
                        className="text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleLoadSavedSnapshot(t)}
                      disabled={!gns3Online || !!busyAction}
                      className="w-full rounded-lg border border-signal/40 bg-signal/10 py-1.5 font-mono text-[11px] font-bold text-signal hover:bg-signal/20 transition disabled:opacity-40"
                    >
                      Desplegar en GNS3
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modal: Nuevo Proyecto GNS3 */}
      {showNewProjectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <form
            onSubmit={handleCreateProject}
            className="noc-panel w-full max-w-md rounded-2xl p-5 space-y-4 border border-signal/30"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <FolderPlus className="h-4 w-4 text-signal" /> Nuevo Proyecto en GNS3
              </h2>
              <button type="button" onClick={() => setShowNewProjectModal(false)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <input
              autoFocus
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              placeholder="Ej: topologia-ospf-fortigate"
              className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 font-mono text-xs text-white focus:border-signal focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewProjectModal(false)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-xs text-slate-300"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={!newProjectName.trim() || !!busyAction}
                className="rounded-xl bg-signal px-4 py-2 text-xs font-bold text-ink-950"
              >
                Crear y Abrir
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Plantillas Rápidas */}
      {showPresetsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="noc-panel w-full max-w-2xl rounded-2xl p-5 space-y-4 border border-signal/30">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Layers className="h-4 w-4 text-signal" /> Plantillas Rápidas Prearmadas
              </h2>
              <button type="button" onClick={() => setShowPresetsModal(false)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {STARTER_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleLaunchPreset(p.id)}
                  className="text-left rounded-xl border border-slate-800 bg-[#05080f] p-4 hover:border-signal transition space-y-2"
                >
                  <div className="font-bold text-white">{p.title}</div>
                  <p className="text-slate-400 text-[11px]">{p.description}</p>
                  <div className="flex flex-wrap gap-1">
                    {p.badges.map((b) => (
                      <span
                        key={b}
                        className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-signal"
                      >
                        {b}
                      </span>
                    ))}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Registrar Nueva Plantilla desde Imágenes QEMU en GNS3 */}
      {showImagesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="noc-panel w-full max-w-3xl rounded-2xl p-5 space-y-4 border border-signal/30">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <HardDrive className="h-4 w-4 text-signal" />
                  Imágenes Disponibles en GNS3 sin Plantilla ({unregisteredImages.length})
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Registra cualquiera de estas imágenes instaladas en tu servidor GNS3 para arrastrarlas al lienzo.
                </p>
              </div>
              <button type="button" onClick={() => setShowImagesModal(false)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <div className="max-h-[420px] overflow-y-auto space-y-2 pr-1 text-xs">
              {unregisteredImages.map((img) => (
                <div
                  key={img.filename}
                  className="rounded-xl border border-slate-800 bg-[#05080f] p-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-white">{img.suggestedName}</span>
                      <span className="rounded bg-signal/15 px-1.5 py-0.5 font-mono text-[10px] text-signal">
                        {img.suggestedCategory}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">
                        {img.filesizeMb} MB · {img.suggestedRam} MB RAM · {img.suggestedAdapters} NICs
                      </span>
                    </div>
                    <div className="font-mono text-[10px] text-slate-500 truncate mt-0.5">
                      {img.filename}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={registeringImg === img.filename}
                    onClick={() => handleRegisterImageTemplate(img)}
                    className="rounded-xl bg-signal px-3.5 py-1.5 text-xs font-bold text-ink-950 hover:bg-signal-dim transition shrink-0 disabled:opacity-50"
                  >
                    {registeringImg === img.filename ? "Registrando..." : "Crear Plantilla y Usar"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Live Captures & Console Modals */}
      <PacketCapturePanel
        target={captureTarget}
        onStopCapture={async (linkId) => {
          const lk = links.find((x) => x.linkId === linkId);
          if (lk) await handleLinkAction(lk, "stop_capture");
        }}
        onClose={() => setCaptureTarget(null)}
      />

      <NodeConfigureModal
        node={configModalNode}
        onClose={() => setConfigNodeId(null)}
        onStopNode={async (n) => {
          await handleNodeAction(n, "stop");
        }}
        onSaveConfig={handleSaveNodeConfigModal}
      />

      <LinkFiltersModal
        link={filterModalLink}
        onClose={() => setFilterLinkId(null)}
        onSaveLink={handleSaveLinkFilters}
      />

      <ConsoleTerminalModal
        target={consoleTarget}
        targets={consoleTargets}
        onSwitchTarget={setConsoleTarget}
        onClose={() => setConsoleTarget(null)}
      />
    </div>
  );
}

function guessTemplateSlugFromNode(node: StudioNode, catalog: CatalogTemplateItem[]): string {
  const disk = (node.diskImage || "").toLowerCase();
  if (disk) {
    const match = catalog.find((c) => c.diskImage && c.diskImage.toLowerCase() === disk);
    if (match) return match.name;
  }
  return node.name;
}

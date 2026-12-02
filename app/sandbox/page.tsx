"use client";

import React, { useEffect, useState } from "react";
import {
  Box,
  Play,
  Square,
  RotateCcw,
  ExternalLink,
  Layers,
  Network,
  Shield,
  Server,
  Copy,
  Check,
  AlertTriangle,
  Terminal,
  Plus,
  Trash2,
  Save,
  Cable,
  Wrench,
  FolderOpen,
} from "lucide-react";
import { TopologyViewer, ActiveDeviceInfo, ActiveLinkInfo } from "@/components/TopologyViewer";
import { ConsoleTerminalModal, ConsoleTarget } from "@/components/ConsoleTerminalModal";
import { PacketCapturePanel, CaptureTarget } from "@/components/PacketCapturePanel";
import type { LabDevice, LabLink } from "@/lib/content";

interface SandboxPresetSpec {
  id: string;
  title: string;
  description: string;
  badges: string[];
  icon: React.ComponentType<{ className?: string }>;
  devices: LabDevice[];
  links: LabLink[];
}

interface CustomTopology {
  slug: string;
  title: string;
  devices: LabDevice[];
  links: LabLink[];
}

interface Gns3TemplateItem {
  name: string;
  templateType: string;
  category: string;
}

const DEFAULT_TEMPLATES: Gns3TemplateItem[] = [
  { name: "vios-l3", templateType: "qemu", category: "router" },
  { name: "vios-l2", templateType: "qemu", category: "switch" },
  { name: "vpcs", templateType: "vpcs", category: "guest" },
  { name: "fortigate", templateType: "qemu", category: "firewall" },
  { name: "asav", templateType: "qemu", category: "firewall" },
  { name: "noble-linux", templateType: "qemu", category: "guest" },
  { name: "Ethernet switch", templateType: "ethernet_switch", category: "switch" },
  { name: "NAT", templateType: "nat", category: "guest" },
  { name: "Cloud", templateType: "cloud", category: "guest" },
];

const PRESETS: SandboxPresetSpec[] = [
  {
    id: "ccna-free-3r",
    title: "3 Routers Cisco IOSv-L3 en Triángulo OSPF",
    description:
      "Ideal para experimentar con enrutamiento dinámico OSPFv2, EIGRP, rutas estáticas, redistribución y HSRP.",
    badges: ["R1 (vios-l3)", "R2 (vios-l3)", "R3 (vios-l3)"],
    icon: Network,
    devices: [
      { name: "R1", template: "vios-l3", x: -180, y: 0 },
      { name: "R2", template: "vios-l3", x: 0, y: -150 },
      { name: "R3", template: "vios-l3", x: 180, y: 0 },
    ],
    links: [
      { a: "R1", aPort: 0, b: "R2", bPort: 0 },
      { a: "R2", aPort: 1, b: "R3", bPort: 0 },
      { a: "R1", aPort: 1, b: "R3", bPort: 1 },
    ],
  },
  {
    id: "ccna-free-2s-2p",
    title: "2 Switches Cisco IOSv-L2 + 2 PCs VPCS",
    description:
      "Topología perfecta para diseñar VLANs, enlaces troncales 802.1Q, EtherChannel LACP y Spanning Tree.",
    badges: ["SW1 (vios-l2)", "SW2 (vios-l2)", "PC1 (vpcs)", "PC2 (vpcs)"],
    icon: Server,
    devices: [
      { name: "SW1", template: "vios-l2", x: -130, y: -70 },
      { name: "SW2", template: "vios-l2", x: 130, y: -70 },
      { name: "PC1", template: "vpcs", x: -130, y: 110 },
      { name: "PC2", template: "vpcs", x: 130, y: 110 },
    ],
    links: [
      { a: "SW1", aPort: 0, b: "SW2", bPort: 0 },
      { a: "SW1", aPort: 1, b: "SW2", bPort: 1 },
      { a: "SW1", aPort: 2, b: "PC1", bPort: 0 },
      { a: "SW2", aPort: 2, b: "PC2", bPort: 0 },
    ],
  },
  {
    id: "sec-free-fgt-cisco",
    title: "Firewall Fortinet FortiGate + Router Cisco + Servidor Linux",
    description:
      "Práctica de integración perimetral: enrutamiento entre Cisco y Fortinet, NAT, inspección y DMZ.",
    badges: ["FGT1 (fortigate)", "R1 (vios-l3)", "SRV1 (noble-linux)"],
    icon: Shield,
    devices: [
      { name: "FGT1", template: "fortigate", x: 0, y: -120 },
      { name: "R1", template: "vios-l3", x: -160, y: 80 },
      { name: "SRV1", template: "noble-linux", x: 160, y: 80 },
    ],
    links: [
      { a: "FGT1", aPort: 0, b: "R1", bPort: 0 },
      { a: "FGT1", aPort: 1, b: "SRV1", bPort: 0 },
    ],
  },
  {
    id: "ccnp-free-bgp-mpls",
    title: "Topología CCNP: 2 Routers BGP Core + 2 Switches Distribución",
    description:
      "Escenario avanzado para probar sesiones eBGP con doble ISP, QoS con MQC y VRF-lite.",
    badges: ["CORE-1 (vios-l3)", "CORE-2 (vios-l3)", "DIST-1 (vios-l2)", "DIST-2 (vios-l2)"],
    icon: Layers,
    devices: [
      { name: "CORE-1", template: "vios-l3", x: -150, y: -110 },
      { name: "CORE-2", template: "vios-l3", x: 150, y: -110 },
      { name: "DIST-1", template: "vios-l2", x: -150, y: 85 },
      { name: "DIST-2", template: "vios-l2", x: 150, y: 85 },
    ],
    links: [
      { a: "CORE-1", aPort: 0, b: "CORE-2", bPort: 0 },
      { a: "CORE-1", aPort: 1, b: "DIST-1", bPort: 0 },
      { a: "CORE-2", aPort: 1, b: "DIST-2", bPort: 0 },
      { a: "DIST-1", aPort: 1, b: "DIST-2", bPort: 1 },
    ],
  },
];

function nextPrefixForTemplate(tpl: string): string {
  const t = tpl.toLowerCase();
  if (t.includes("l3")) return "R";
  if (t.includes("l2") || t.includes("switch")) return "SW";
  if (t.includes("forti")) return "FGT";
  if (t.includes("asa")) return "ASA";
  if (t.includes("linux") || t.includes("noble")) return "SRV";
  if (t.includes("vpcs")) return "PC";
  if (t.includes("nat")) return "NAT";
  if (t.includes("cloud")) return "CLOUD";
  return "NODE";
}

export default function SandboxPage() {
  const [mode, setMode] = useState<"presets" | "builder">("presets");
  const [selectedPreset, setSelectedPreset] = useState("ccna-free-3r");

  // Builder state
  const [customTitle, setCustomTitle] = useState("Mi Topología Libre");
  const [customSlug, setCustomSlug] = useState("mi-topologia-libre");
  const [customDevices, setCustomDevices] = useState<LabDevice[]>([
    { name: "R1", template: "vios-l3", x: -150, y: -50 },
    { name: "SW1", template: "vios-l2", x: 150, y: -50 },
    { name: "PC1", template: "vpcs", x: 150, y: 110 },
  ]);
  const [customLinks, setCustomLinks] = useState<LabLink[]>([
    { a: "R1", aPort: 0, b: "SW1", bPort: 0 },
    { a: "SW1", aPort: 1, b: "PC1", bPort: 0 },
  ]);
  const [savedTopologies, setSavedTopologies] = useState<CustomTopology[]>([]);
  const [templates, setTemplates] = useState<Gns3TemplateItem[]>(DEFAULT_TEMPLATES);
  const [newTpl, setNewTpl] = useState("vios-l3");
  const [newNodeName, setNewNodeName] = useState("");
  const [linkA, setLinkA] = useState("R1");
  const [linkAPort, setLinkAPort] = useState(0);
  const [linkB, setLinkB] = useState("SW1");
  const [linkBPort, setLinkBPort] = useState(0);
  const [savingTopo, setSavingTopo] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  // Deployment & console state
  const [isLaunching, setIsLaunching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [deployedData, setDeployedData] = useState<{
    projectId: string;
    gns3Host: string;
    webProjectUrl: string;
    devices: {
      nodeId?: string;
      name: string;
      status: string;
      consolePort?: number;
      telnetUrl?: string | null;
      webConsoleUrl?: string;
    }[];
    links?: ActiveLinkInfo[];
  } | null>(null);
  const [gns3Host, setGns3Host] = useState("");
  const [copiedPort, setCopiedPort] = useState<number | null>(null);
  const [consoleTarget, setConsoleTarget] = useState<ConsoleTarget | null>(null);
  const [captureTarget, setCaptureTarget] = useState<CaptureTarget | null>(null);

  const activePreset = PRESETS.find((p) => p.id === selectedPreset) || PRESETS[0];
  const displayDevices = mode === "presets" ? activePreset.devices : customDevices;
  const displayLinks = mode === "presets" ? activePreset.links : customLinks;
  const activeSlug = mode === "presets" ? selectedPreset : customSlug || "custom";
  const activeTitle = mode === "presets" ? activePreset.title : customTitle || "Topología Custom";

  const fetchSandboxMeta = async () => {
    try {
      const res = await fetch("/api/sandbox");
      const data = await res.json();
      if (Array.isArray(data.topologies)) setSavedTopologies(data.topologies);
      if (Array.isArray(data.templates) && data.templates.length > 0) setTemplates(data.templates);
    } catch {}
  };

  useEffect(() => {
    fetch("/api/gns3/status")
      .then((res) => res.json())
      .then((d) => {
        if (d.host) setGns3Host(d.host);
      })
      .catch(() => {});
    fetchSandboxMeta();
  }, []);

  useEffect(() => {
    setDeployedData(null);
    setCaptureTarget(null);
    setErrorMsg(null);
    const query =
      mode === "presets"
        ? `sandboxPreset=${encodeURIComponent(selectedPreset)}`
        : `sandboxSlug=${encodeURIComponent(customSlug || "custom")}`;
    fetch(`/api/gns3/deploy?${query}`)
      .then((res) => res.json())
      .then((d) => {
        if (d.deployed) setDeployedData(d);
      })
      .catch(() => {});
  }, [mode, selectedPreset, customSlug]);

  // Add node in Visual Builder
  const handleAddNode = () => {
    const prefix = nextPrefixForTemplate(newTpl);
    let candidate = newNodeName.trim();
    if (!candidate) {
      let n = 1;
      while (customDevices.some((d) => d.name.toLowerCase() === `${prefix}${n}`.toLowerCase())) n++;
      candidate = `${prefix}${n}`;
    } else if (customDevices.some((d) => d.name.toLowerCase() === candidate.toLowerCase())) {
      setErrorMsg(`Ya existe un nodo llamado ${candidate}.`);
      return;
    }

    const idx = customDevices.length;
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const x = -180 + col * 120;
    const y = -110 + row * 120;

    setCustomDevices((prev) => [...prev, { name: candidate, template: newTpl, x, y }]);
    setNewNodeName("");
    setErrorMsg(null);
  };

  const handleRemoveNode = (name: string) => {
    setCustomDevices((prev) => prev.filter((d) => d.name !== name));
    setCustomLinks((prev) => prev.filter((l) => l.a !== name && l.b !== name));
  };

  const handleMoveNode = (name: string, dx: number, dy: number) => {
    setCustomDevices((prev) =>
      prev.map((d) => (d.name === name ? { ...d, x: d.x + dx, y: d.y + dy } : d))
    );
  };

  const handleAddLink = () => {
    if (!linkA || !linkB || linkA === linkB) {
      setErrorMsg("Selecciona dos nodos distintos para enlazar.");
      return;
    }
    const conflict = customLinks.some(
      (l) =>
        (l.a === linkA && l.aPort === linkAPort) ||
        (l.b === linkA && l.bPort === linkAPort) ||
        (l.a === linkB && l.aPort === linkBPort) ||
        (l.b === linkB && l.bPort === linkBPort)
    );
    if (conflict) {
      setErrorMsg("Uno de los puertos seleccionados ya está ocupado.");
      return;
    }
    setCustomLinks((prev) => [...prev, { a: linkA, aPort: linkAPort, b: linkB, bPort: linkBPort }]);
    setErrorMsg(null);
  };

  const handleRemoveLink = (idx: number) => {
    setCustomLinks((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveCustom = async () => {
    if (!customTitle.trim() || customDevices.length === 0) {
      setErrorMsg("Asigna un título y agrega al menos un nodo antes de guardar.");
      return;
    }
    try {
      setSavingTopo(true);
      setSaveMsg(null);
      const res = await fetch("/api/sandbox", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: customSlug,
          title: customTitle.trim(),
          devices: customDevices,
          links: customLinks,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error);
      setCustomSlug(data.topology.slug);
      setSaveMsg(`Topología "${data.topology.title}" guardada en SQLite.`);
      await fetchSandboxMeta();
    } catch (e: any) {
      setErrorMsg(e.message);
    } finally {
      setSavingTopo(false);
    }
  };

  const handleLoadCustom = (topo: CustomTopology) => {
    setMode("builder");
    setCustomSlug(topo.slug);
    setCustomTitle(topo.title);
    setCustomDevices(topo.devices);
    setCustomLinks(topo.links);
    if (topo.devices.length >= 2) {
      setLinkA(topo.devices[0].name);
      setLinkB(topo.devices[1].name);
    }
    setSaveMsg(null);
  };

  const handleDeleteCustom = async (slug: string) => {
    await fetch(`/api/sandbox?slug=${encodeURIComponent(slug)}`, { method: "DELETE" });
    await fetchSandboxMeta();
  };

  const handleClonePreset = (preset: SandboxPresetSpec) => {
    setMode("builder");
    setCustomTitle(`${preset.title} (Custom)`);
    setCustomSlug(`${preset.id}-custom-${Date.now().toString().slice(-4)}`);
    setCustomDevices(preset.devices.map((d) => ({ ...d })));
    setCustomLinks(preset.links.map((l) => ({ ...l })));
  };

  const handleAction = async (action: "start" | "stop" | "reset") => {
    try {
      setIsLaunching(true);
      setErrorMsg(null);
      const payload =
        mode === "presets"
          ? { sandboxPreset: selectedPreset, action }
          : {
              sandboxSlug: customSlug || "custom",
              customDevices,
              customLinks,
              action,
            };

      const res = await fetch("/api/gns3/deploy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "Error al operar en GNS3");
      }
      if (action === "stop") {
        setDeployedData((prev) =>
          prev
            ? { ...prev, devices: prev.devices.map((d) => ({ ...d, status: "stopped" })) }
            : null
        );
      } else {
        setDeployedData(data);
      }
      return data;
    } catch (e: any) {
      setErrorMsg(e.message);
      return null;
    } finally {
      setIsLaunching(false);
    }
  };

  const handleNodeAction = async (deviceName: string, action: "start" | "stop" | "reload") => {
    if (!deployedData?.projectId) return;
    const dev = deployedData.devices.find((d) => d.name === deviceName);
    if (!dev?.nodeId) return;

    try {
      setErrorMsg(null);
      const res = await fetch("/api/gns3/node", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: deployedData.projectId,
          nodeId: dev.nodeId,
          action,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error);

      setDeployedData((prev) =>
        prev
          ? {
              ...prev,
              devices: prev.devices.map((d) => (d.name === deviceName ? data.node : d)),
            }
          : prev
      );
    } catch (e: any) {
      setErrorMsg(e.message);
    }
  };

  const handleStartCapture = async (linkId: string, label: string) => {
    if (!deployedData?.projectId) return;
    try {
      const res = await fetch("/api/gns3/capture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: deployedData.projectId, linkId, action: "start" }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "Error al capturar enlace");
      setDeployedData((prev) =>
        prev
          ? {
              ...prev,
              links: (prev.links || []).map((l) =>
                l.linkId === linkId ? { ...l, capturing: true } : l
              ),
            }
          : prev
      );
      setCaptureTarget({ projectId: deployedData.projectId, linkId, label, capturing: true });
    } catch (e: any) {
      setErrorMsg(e.message);
    }
  };

  const handleStopCapture = async (linkId: string) => {
    if (!deployedData?.projectId) return;
    try {
      const res = await fetch("/api/gns3/capture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: deployedData.projectId, linkId, action: "stop" }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "Error al detener captura");
      setDeployedData((prev) =>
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
      setErrorMsg(e.message);
    }
  };

  const handleOpenConsole = async (deviceName: string) => {
    let proj = deployedData;
    let dev = proj?.devices.find((d) => d.name === deviceName);

    if (!proj || !dev || dev.status !== "started") {
      const started = await handleAction("start");
      if (!started) return;
      proj = started;
      dev = proj?.devices.find((d) => d.name === deviceName);
    }

    if (!proj || !dev?.consolePort) {
      setErrorMsg(`El dispositivo ${deviceName} no tiene puerto Telnet activo todavía.`);
      return;
    }

    const spec = displayDevices.find((d) => d.name === deviceName);
    setConsoleTarget({
      deviceName,
      template: spec?.template || "node",
      consolePort: dev.consolePort,
      gns3Host: proj.gns3Host,
      webConsoleUrl: dev.webConsoleUrl,
      sessionKey: `sandbox-${activeSlug}:${deviceName}`,
    });
  };

  const copyTelnet = (port: number) => {
    const host = deployedData?.gns3Host || "localhost";
    navigator.clipboard.writeText(`telnet ${host} ${port}`);
    setCopiedPort(port);
    setTimeout(() => setCopiedPort(null), 2000);
  };

  const activeDeviceMap: Record<string, ActiveDeviceInfo> = {};
  if (deployedData) {
    deployedData.devices.forEach((d) => {
      activeDeviceMap[d.name] = {
        nodeId: d.nodeId,
        status: d.status,
        consolePort: d.consolePort,
        telnetUrl: d.telnetUrl,
        webConsoleUrl: d.webConsoleUrl,
      };
    });
  }
  const hasRunningNodes = !!deployedData?.devices?.some((d) => d.status === "started");
  const projectsWebUrl = gns3Host
    ? `${gns3Host.replace(/\/+$/, "")}/static/web-ui/server/1/projects`
    : "#";

  return (
    <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8 space-y-6">
      {/* Header + Mode Switch */}
      <div className="noc-panel rounded-2xl p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-signal/30 bg-signal/10 px-3 py-1 font-mono text-[11px] font-semibold text-signal">
            <Box className="h-3.5 w-3.5" />
            LABORATORIO LIBRE &amp; CONSTRUCTOR DE TOPOLOGÍAS
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-2">
            Sandbox Visual en GNS3
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Usa plantillas rápidas o diseña tus propias topologías agregando routers, switches, firewalls, Linux, NAT o Cloud.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex rounded-xl border border-slate-700 bg-[#05080f] p-1 text-xs font-semibold">
            <button
              onClick={() => setMode("presets")}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 transition ${
                mode === "presets"
                  ? "bg-signal text-ink-950 font-bold"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Plantillas
            </button>
            <button
              onClick={() => setMode("builder")}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 transition ${
                mode === "builder"
                  ? "bg-signal text-ink-950 font-bold"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Wrench className="h-3.5 w-3.5" />
              Constructor Visual
            </button>
          </div>

          <a
            href={deployedData?.webProjectUrl || projectsWebUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 rounded-xl border border-signal/40 bg-signal/15 px-4 py-2.5 text-xs font-bold text-signal hover:bg-signal/25 transition"
          >
            <ExternalLink className="h-4 w-4" />
            GNS3 Web UI
          </a>
        </div>
      </div>

      {/* MODE 1: PRESETS */}
      {mode === "presets" && (
        <div className="space-y-3">
          <h2 className="font-display text-base font-bold text-white">
            Plantillas de Topología Libre:
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {PRESETS.map((p) => {
              const Icon = p.icon;
              const isSelected = selectedPreset === p.id;
              return (
                <div
                  key={p.id}
                  onClick={() => setSelectedPreset(p.id)}
                  className={`flex flex-col justify-between rounded-2xl border p-5 cursor-pointer transition space-y-3 ${
                    isSelected
                      ? "border-signal bg-signal/10 shadow-glow"
                      : "noc-panel hover:border-slate-600"
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
                          isSelected
                            ? "border-signal bg-signal/20 text-signal"
                            : "border-slate-700 bg-[#05080f] text-slate-400"
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="font-display font-bold text-white text-sm sm:text-base">
                        {p.title}
                      </h3>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">{p.description}</p>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {p.badges.map((d, i) => (
                        <span
                          key={i}
                          className="rounded border border-slate-800 bg-[#05080f] px-2 py-0.5 text-[10px] font-mono text-slate-400"
                        >
                          {d}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
                    <span className="font-bold text-signal">
                      {isSelected ? "✓ Plantilla Activa" : "Seleccionar Topología"}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleClonePreset(p);
                      }}
                      className="rounded-lg border border-slate-700 bg-[#05080f] px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:border-signal hover:text-signal transition"
                    >
                      Editar en Constructor
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MODE 2: VISUAL BUILDER */}
      {mode === "builder" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left: Nodes & Links Builder */}
          <div className="lg:col-span-2 noc-panel rounded-2xl p-5 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div className="flex-1 space-y-1">
                <label className="text-[10px] font-mono uppercase text-slate-400">
                  Nombre de Topología Custom
                </label>
                <div className="flex gap-2">
                  <input
                    value={customTitle}
                    onChange={(e) => {
                      setCustomTitle(e.target.value);
                      setCustomSlug(
                        e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9-]+/g, "-")
                          .replace(/^-|-$/g, "") || "custom"
                      );
                    }}
                    className="w-full rounded-lg border border-slate-700 bg-[#05080f] px-3 py-1.5 text-xs font-bold text-white focus:border-signal focus:outline-none"
                    placeholder="Ej: Red Sucursal OSPF + NAT"
                  />
                  <button
                    onClick={handleSaveCustom}
                    disabled={savingTopo}
                    className="flex items-center gap-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-3.5 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/30 transition shrink-0"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {savingTopo ? "Guardando..." : "Guardar"}
                  </button>
                </div>
              </div>
            </div>

            {saveMsg && (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 px-3 py-2 text-xs text-emerald-300">
                {saveMsg}
              </div>
            )}

            {/* Add Node row */}
            <div className="rounded-xl border border-slate-800 bg-[#05080f] p-3.5 space-y-2.5">
              <div className="text-xs font-bold text-white flex items-center gap-2">
                <Plus className="h-4 w-4 text-signal" />
                Agregar Dispositivo ({templates.length} plantillas GNS3 disponibles)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  value={newTpl}
                  onChange={(e) => setNewTpl(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-ink-900 px-3 py-2 text-xs font-mono text-slate-200 focus:border-signal focus:outline-none"
                >
                  {templates.map((t) => (
                    <option key={t.name} value={t.name}>
                      {t.name} ({t.category})
                    </option>
                  ))}
                </select>
                <input
                  value={newNodeName}
                  onChange={(e) => setNewNodeName(e.target.value)}
                  placeholder="Nombre (auto si se deja vacío)"
                  className="rounded-lg border border-slate-700 bg-ink-900 px-3 py-2 text-xs font-mono text-slate-200 focus:border-signal focus:outline-none"
                />
                <button
                  onClick={handleAddNode}
                  className="flex items-center justify-center gap-1.5 rounded-lg bg-signal px-4 py-2 text-xs font-bold text-ink-950 hover:bg-signal-dim transition"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Añadir Nodo
                </button>
              </div>
            </div>

            {/* Add Link row */}
            <div className="rounded-xl border border-slate-800 bg-[#05080f] p-3.5 space-y-2.5">
              <div className="text-xs font-bold text-white flex items-center gap-2">
                <Cable className="h-4 w-4 text-signal" />
                Conectar Enlace Entre Equipos
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-center">
                <select
                  value={linkA}
                  onChange={(e) => setLinkA(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-ink-900 px-2.5 py-2 text-xs font-mono text-slate-200"
                >
                  {customDevices.map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0}
                  max={15}
                  value={linkAPort}
                  onChange={(e) => setLinkAPort(Number(e.target.value))}
                  className="rounded-lg border border-slate-700 bg-ink-900 px-2.5 py-2 text-xs font-mono text-slate-200"
                  title="Puerto lógico A"
                />
                <select
                  value={linkB}
                  onChange={(e) => setLinkB(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-ink-900 px-2.5 py-2 text-xs font-mono text-slate-200"
                >
                  {customDevices.map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0}
                  max={15}
                  value={linkBPort}
                  onChange={(e) => setLinkBPort(Number(e.target.value))}
                  className="rounded-lg border border-slate-700 bg-ink-900 px-2.5 py-2 text-xs font-mono text-slate-200"
                  title="Puerto lógico B"
                />
                <button
                  onClick={handleAddLink}
                  className="col-span-2 sm:col-span-1 rounded-lg border border-signal/40 bg-signal/15 px-3 py-2 text-xs font-bold text-signal hover:bg-signal/25 transition"
                >
                  + Enlazar
                </button>
              </div>
            </div>

            {/* Nodes & Links compact editors */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1.5">
                <div className="font-mono text-[11px] uppercase text-slate-400">
                  Nodos ({customDevices.length})
                </div>
                <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                  {customDevices.map((d) => (
                    <div
                      key={d.name}
                      className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#05080f] px-3 py-1.5"
                    >
                      <div>
                        <span className="font-mono font-bold text-white">{d.name}</span>{" "}
                        <span className="font-mono text-[10px] text-slate-400">({d.template})</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleMoveNode(d.name, -40, 0)}
                          className="rounded border border-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400 hover:text-white"
                          title="Mover izquierda"
                        >
                          ←
                        </button>
                        <button
                          onClick={() => handleMoveNode(d.name, 40, 0)}
                          className="rounded border border-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400 hover:text-white"
                          title="Mover derecha"
                        >
                          →
                        </button>
                        <button
                          onClick={() => handleMoveNode(d.name, 0, -40)}
                          className="rounded border border-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400 hover:text-white"
                          title="Mover arriba"
                        >
                          ↑
                        </button>
                        <button
                          onClick={() => handleMoveNode(d.name, 0, 40)}
                          className="rounded border border-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400 hover:text-white"
                          title="Mover abajo"
                        >
                          ↓
                        </button>
                        <button
                          onClick={() => handleRemoveNode(d.name)}
                          className="ml-1 text-rose-400 hover:text-rose-300"
                          title="Eliminar nodo"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="font-mono text-[11px] uppercase text-slate-400">
                  Enlaces ({customLinks.length})
                </div>
                <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                  {customLinks.map((lk, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#05080f] px-3 py-1.5 font-mono"
                    >
                      <span className="text-slate-200">
                        {lk.a}:p{lk.aPort} ↔ {lk.b}:p{lk.bPort}
                      </span>
                      <button
                        onClick={() => handleRemoveLink(idx)}
                        className="text-rose-400 hover:text-rose-300"
                        title="Eliminar enlace"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Saved Topologies List */}
          <div className="noc-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-signal">
              <FolderOpen className="h-4 w-4" />
              Mis Topologías Guardadas ({savedTopologies.length})
            </div>

            {savedTopologies.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-xs text-slate-500">
                Aún no tienes topologías personalizadas guardadas. Diseña una a la izquierda y pulsa &quot;Guardar&quot;.
              </div>
            ) : (
              <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                {savedTopologies.map((t) => (
                  <div
                    key={t.slug}
                    className={`rounded-xl border p-3 text-xs transition ${
                      customSlug === t.slug
                        ? "border-signal bg-signal/10"
                        : "border-slate-800 bg-[#05080f] hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        onClick={() => handleLoadCustom(t)}
                        className="text-left flex-1"
                      >
                        <div className="font-bold text-white">{t.title}</div>
                        <div className="font-mono text-[10px] text-slate-400 mt-0.5">
                          {t.devices.length} nodos · {t.links.length} enlaces
                        </div>
                      </button>
                      <button
                        onClick={() => handleDeleteCustom(t.slug)}
                        className="text-slate-500 hover:text-rose-400"
                        title="Eliminar"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Controls & Console List */}
      <div className="noc-panel rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center sm:text-left">
            <div className="text-sm font-bold text-white flex items-center justify-center sm:justify-start gap-2">
              <span>{activeTitle}</span>
              {deployedData && (
                <span
                  className={`rounded px-2 py-0.5 font-mono text-[10px] ${
                    hasRunningNodes
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-amber-500/20 text-amber-300"
                  }`}
                >
                  {hasRunningNodes ? "Corriendo" : "Detenido"}: {deployedData.projectId.slice(0, 8)}...
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400">
              Doble clic en un equipo abre consola xterm.js · Clic derecho en un enlace inicia captura Wireshark (.pcap).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!hasRunningNodes ? (
              <button
                onClick={() => handleAction("start")}
                disabled={isLaunching || displayDevices.length === 0}
                className="flex items-center gap-2 rounded-xl bg-signal px-6 py-2.5 text-xs font-bold text-ink-950 hover:bg-signal-dim shadow-glow transition disabled:opacity-50"
              >
                <Play className="h-4 w-4 fill-current" />
                {isLaunching ? "Aprovisionando en GNS3..." : "Iniciar Sandbox en GNS3"}
              </button>
            ) : (
              <>
                <button
                  onClick={() => handleAction("stop")}
                  disabled={isLaunching}
                  className="flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/20 transition"
                >
                  <Square className="h-3.5 w-3.5" />
                  Detener
                </button>
                <button
                  onClick={() => handleAction("reset")}
                  disabled={isLaunching}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-ink-850 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-white transition"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reconstruir
                </button>
                <a
                  href={deployedData!.webProjectUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 rounded-xl border border-signal/40 bg-signal/15 px-4 py-2 text-xs font-bold text-signal hover:bg-signal/25 transition"
                >
                  Abrir WebUI GNS3 <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </>
            )}
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-300 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {deployedData && deployedData.devices?.length > 0 && (
          <div className="pt-3 border-t border-slate-800 space-y-2">
            <div className="text-xs font-semibold text-slate-300">
              Consolas Activas ({activeTitle}):
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
              {deployedData.devices.map((d) => (
                <div
                  key={d.name}
                  className="rounded-xl border border-slate-800 bg-[#05080f] p-3 text-center space-y-2"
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

      {/* Interactive SVG Topology */}
      <TopologyViewer
        devices={displayDevices}
        links={displayLinks}
        activeDevices={activeDeviceMap}
        activeLinks={deployedData?.links || []}
        gns3Host={deployedData?.gns3Host}
        onOpenConsole={handleOpenConsole}
        onNodeAction={handleNodeAction}
        onStartCapture={handleStartCapture}
        onStopCapture={handleStopCapture}
        onOpenCapture={(linkId, label, capturing) => {
          if (deployedData?.projectId) {
            setCaptureTarget({ projectId: deployedData.projectId, linkId, label, capturing });
          }
        }}
        onStartLab={() => handleAction("start")}
      />

      <PacketCapturePanel
        target={captureTarget}
        onStopCapture={handleStopCapture}
        onClose={() => setCaptureTarget(null)}
      />

      <ConsoleTerminalModal
        target={consoleTarget}
        targets={(deployedData?.devices || [])
          .filter((d) => !!d.consolePort)
          .map((d) => {
            const spec = displayDevices.find((x) => x.name === d.name);
            return {
              deviceName: d.name,
              template: spec?.template || "node",
              consolePort: d.consolePort!,
              gns3Host: deployedData?.gns3Host || "localhost",
              webConsoleUrl: d.webConsoleUrl,
              sessionKey: `sandbox-${activeSlug}:${d.name}`,
            };
          })}
        onSwitchTarget={setConsoleTarget}
        onClose={() => setConsoleTarget(null)}
      />
    </div>
  );
}

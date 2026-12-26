"use client";

import React, { useEffect, useId, useState } from "react";
import {
  AlertTriangle,
  Cpu,
  Network,
  Plus,
  Save,
  Settings2,
  Square,
  Trash2,
} from "lucide-react";
import type { StudioNode } from "@/components/Gns3StudioCanvas";
import { Button, Modal, SelectInput, TextInput, TextareaInput } from "@/components/ui";

interface Props {
  node: StudioNode | null;
  onClose: () => void;
  onStopNode: (node: StudioNode) => Promise<void>;
  onSaveConfig: (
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
  ) => Promise<void>;
}

const GNS3_SYMBOL_PRESETS = [
  { value: "", label: "Por defecto del dispositivo" },
  { value: ":/symbols/router.svg", label: "Router (:/symbols/router.svg)" },
  { value: ":/symbols/wireless_router.svg", label: "Wireless Router / WLC (:/symbols/wireless_router.svg)" },
  { value: ":/symbols/multilayer_switch.svg", label: "Switch L3 / Multilayer (:/symbols/multilayer_switch.svg)" },
  { value: ":/symbols/ethernet_switch.svg", label: "Switch L2 (:/symbols/ethernet_switch.svg)" },
  { value: ":/symbols/ethernet_hub.svg", label: "Ethernet Hub (:/symbols/ethernet_hub.svg)" },
  { value: ":/symbols/firewall.svg", label: "Firewall (:/symbols/firewall.svg)" },
  { value: ":/symbols/server.svg", label: "Server / Linux (:/symbols/server.svg)" },
  { value: ":/symbols/docker_guest.svg", label: "Docker Guest (:/symbols/docker_guest.svg)" },
  { value: ":/symbols/vpcs_guest.svg", label: "VPCS / Host PC (:/symbols/vpcs_guest.svg)" },
  { value: ":/symbols/cloud.svg", label: "Cloud (:/symbols/cloud.svg)" },
  { value: ":/symbols/nat.svg", label: "NAT (:/symbols/nat.svg)" },
  { value: ":/symbols/qemu_guest.svg", label: "QEMU VM Guest (:/symbols/qemu_guest.svg)" },
];

interface SwitchPortRow {
  name: string;
  port_number: number;
  type: "access" | "dot1q" | "qinq";
  vlan: number;
  ethertype?: string;
}

interface HubPortRow {
  name: string;
  port_number: number;
}

export function NodeConfigureModal({ node, onClose, onStopNode, onSaveConfig }: Props) {
  const formId = useId();
  const [tab, setTab] = useState<"general" | "network" | "hardware">("general");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // General
  const [name, setName] = useState("");
  const [consoleType, setConsoleType] = useState("telnet");
  const [consoleAutoStart, setConsoleAutoStart] = useState(false);
  const [symbol, setSymbol] = useState("");
  const [locked, setLocked] = useState(false);
  const [posZ, setPosZ] = useState(1);
  const [posX, setPosX] = useState(0);
  const [posY, setPosY] = useState(0);
  const [customAdapters, setCustomAdapters] = useState<
    { adapter_number: number; adapter_type?: string; mac_address?: string; port_name?: string }[]
  >([]);

  // QEMU Hardware & Network
  const [ram, setRam] = useState(1024);
  const [cpus, setCpus] = useState(1);
  const [adapters, setAdapters] = useState(4);
  const [adapterType, setAdapterType] = useState("e1000");
  const [firstPortName, setFirstPortName] = useState("");
  const [portNameFormat, setPortNameFormat] = useState("Ethernet{0}");
  const [macAddress, setMacAddress] = useState("");
  const [hdaDiskInterface, setHdaDiskInterface] = useState("virtio");
  const [bootPriority, setBootPriority] = useState("c");
  const [onCloseAction, setOnCloseAction] = useState("power_off");
  const [cpuThrottling, setCpuThrottling] = useState(0);
  const [processPriority, setProcessPriority] = useState("normal");
  const [qemuOptions, setQemuOptions] = useState("");
  const [linkedClone, setLinkedClone] = useState(true);
  const [replicateLinkState, setReplicateLinkState] = useState(true);

  // Switch / Hub / Cloud ports
  const [switchPorts, setSwitchPorts] = useState<SwitchPortRow[]>([]);
  const [hubPorts, setHubPorts] = useState<HubPortRow[]>([]);
  const [cloudPorts, setCloudPorts] = useState<any[]>([]);

  // IOU / Dynamips / Docker / VPCS properties
  const [iouEthAdapters, setIouEthAdapters] = useState(2);
  const [iouSerAdapters, setIouSerAdapters] = useState(2);
  const [iouNvram, setIouNvram] = useState(128);
  const [iouDefaultValues, setIouDefaultValues] = useState(true);
  const [dynNvram, setDynNvram] = useState(256);
  const [dynIdlePc, setDynIdlePc] = useState("");
  const [dockerAdapters, setDockerAdapters] = useState(1);
  const [dockerStartCmd, setDockerStartCmd] = useState("");
  const [dockerEnv, setDockerEnv] = useState("");
  const [dockerResolution, setDockerResolution] = useState("1024x768");
  const [vpcsStartupScript, setVpcsStartupScript] = useState("");

  useEffect(() => {
    if (!node) return;
    setError(null);
    setTab("general");
    setName(node.name);
    setConsoleType(node.consoleType || "telnet");
    setConsoleAutoStart(!!node.consoleAutoStart);
    setSymbol(node.symbol || "");
    setLocked(!!node.locked);
    setPosZ(typeof node.z === "number" ? node.z : 1);
    setPosX(node.x || 0);
    setPosY(node.y || 0);
    setCustomAdapters(
      Array.isArray(node.customAdapters)
        ? node.customAdapters.map((ca: any) => ({
            adapter_number: Number(ca.adapter_number ?? 0),
            adapter_type: ca.adapter_type || "",
            mac_address: ca.mac_address || "",
            port_name: ca.port_name || "",
          }))
        : []
    );

    const p = node.properties || {};
    setRam(typeof p.ram === "number" ? p.ram : 1024);
    setCpus(typeof p.cpus === "number" ? p.cpus : 1);
    setAdapters(typeof p.adapters === "number" ? p.adapters : node.ports.length || 4);
    setAdapterType(p.adapter_type || "e1000");
    setFirstPortName(p.first_port_name || "");
    setPortNameFormat(p.port_name_format || "Ethernet{0}");
    setMacAddress(p.mac_address || "");
    setHdaDiskInterface(p.hda_disk_interface || "virtio");
    setBootPriority(p.boot_priority || "c");
    setOnCloseAction(p.on_close || "power_off");
    setCpuThrottling(typeof p.cpu_throttling === "number" ? p.cpu_throttling : 0);
    setProcessPriority(p.process_priority || "normal");
    setQemuOptions(p.options || "");
    setLinkedClone(p.linked_clone !== false);
    setReplicateLinkState(p.replicate_network_connection_state !== false);

    setIouEthAdapters(typeof p.ethernet_adapters === "number" ? p.ethernet_adapters : 2);
    setIouSerAdapters(typeof p.serial_adapters === "number" ? p.serial_adapters : 2);
    setIouNvram(typeof p.nvram === "number" ? p.nvram : 128);
    setIouDefaultValues(p.use_default_iou_values !== false);
    setDynNvram(typeof p.nvram === "number" ? p.nvram : 256);
    setDynIdlePc(p.idlepc || "");
    setDockerAdapters(typeof p.adapters === "number" ? p.adapters : Math.max(1, node.ports.length || 1));
    setDockerStartCmd(p.start_command || "");
    setDockerEnv(p.environment || "");
    setDockerResolution(p.console_resolution || "1024x768");
    setVpcsStartupScript(p.startup_script || "");

    if (node.nodeType === "ethernet_switch") {
      const mapping = Array.isArray(p.ports_mapping)
        ? p.ports_mapping
        : node.ports.map((pt) => ({
            name: pt.name,
            port_number: pt.portNumber,
            type: "access",
            vlan: 1,
            ethertype: "0x8100",
          }));
      setSwitchPorts(
        mapping.map((m: any) => ({
          name: m.name || `Ethernet${m.port_number}`,
          port_number: Number(m.port_number ?? 0),
          type: m.type === "dot1q" || m.type === "qinq" ? m.type : "access",
          vlan: Number(m.vlan ?? 1),
          ethertype: m.ethertype || "0x8100",
        }))
      );
    } else if (node.nodeType === "ethernet_hub") {
      const mapping = Array.isArray(p.ports_mapping)
        ? p.ports_mapping
        : node.ports.map((pt) => ({ name: pt.name, port_number: pt.portNumber }));
      setHubPorts(
        mapping.map((m: any) => ({
          name: m.name || `Ethernet${m.port_number}`,
          port_number: Number(m.port_number ?? 0),
        }))
      );
    } else if (node.nodeType === "cloud") {
      const mapping =
        Array.isArray(p.ports_mapping) && p.ports_mapping.length > 0
          ? p.ports_mapping
          : node.ports.map((pt, i) => ({
              name: pt.name || `Ethernet${i}`,
              type: pt.linkType === "udp" ? "udp" : "ethernet",
              port_number: pt.portNumber ?? i,
            }));
      setCloudPorts([...mapping]);
    }
  }, [node]);

  const isRunning = node?.status === "started";
  const isQemu = node?.nodeType === "qemu";
  const isIou = node?.nodeType === "iou";
  const isDynamips = node?.nodeType === "dynamips";
  const isDocker = node?.nodeType === "docker";
  const isVpcs = node?.nodeType === "vpcs";
  const isSwitch = node?.nodeType === "ethernet_switch";
  const isHub = node?.nodeType === "ethernet_hub";
  const isCloud = node?.nodeType === "cloud";
  const hasHardwareTab = isQemu || isIou || isDynamips || isDocker || isVpcs;

  const addSwitchPort = () => {
    const nextNum =
      switchPorts.length > 0 ? Math.max(...switchPorts.map((p) => p.port_number)) + 1 : 0;
    setSwitchPorts((prev) => [
      ...prev,
      {
        name: `Ethernet${nextNum}`,
        port_number: nextNum,
        type: "access",
        vlan: 1,
        ethertype: "0x8100",
      },
    ]);
  };

  const addHubPort = () => {
    const nextNum =
      hubPorts.length > 0 ? Math.max(...hubPorts.map((p) => p.port_number)) + 1 : 0;
    setHubPorts((prev) => [...prev, { name: `Ethernet${nextNum}`, port_number: nextNum }]);
  };

  const addCloudUdpPort = () => {
    const idx = cloudPorts.length;
    setCloudPorts((prev) => [
      ...prev,
      {
        name: `UDP tunnel ${idx + 1}`,
        type: "udp",
        lport: 30000 + idx,
        rhost: "127.0.0.1",
        rport: 20000 + idx,
      },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!node) return;
    setSaving(true);
    setError(null);
    try {
      let properties: Record<string, any> | undefined;

      if (!isRunning) {
        if (isQemu) {
          properties = {
            ram: Math.max(64, Number(ram) || 1024),
            cpus: Math.max(1, Math.min(16, Number(cpus) || 1)),
            adapters: Math.max(1, Math.min(32, Number(adapters) || 4)),
            adapter_type: adapterType,
            first_port_name: firstPortName,
            port_name_format: portNameFormat || "Ethernet{0}",
            mac_address: macAddress.trim(),
            hda_disk_interface: hdaDiskInterface,
            boot_priority: bootPriority,
            on_close: onCloseAction,
            cpu_throttling: Math.max(0, Math.min(800, Number(cpuThrottling) || 0)),
            process_priority: processPriority,
            options: qemuOptions,
            linked_clone: linkedClone,
            replicate_network_connection_state: replicateLinkState,
          };
        } else if (isIou) {
          properties = {
            ethernet_adapters: Math.max(0, Math.min(16, Number(iouEthAdapters) || 0)),
            serial_adapters: Math.max(0, Math.min(16, Number(iouSerAdapters) || 0)),
            ram: Math.max(64, Number(ram) || 256),
            nvram: Math.max(16, Number(iouNvram) || 128),
            use_default_iou_values: iouDefaultValues,
          };
        } else if (isDynamips) {
          properties = {
            ram: Math.max(64, Number(ram) || 256),
            nvram: Math.max(32, Number(dynNvram) || 256),
            ...(dynIdlePc.trim() ? { idlepc: dynIdlePc.trim() } : {}),
          };
        } else if (isDocker) {
          properties = {
            adapters: Math.max(1, Math.min(16, Number(dockerAdapters) || 1)),
            start_command: dockerStartCmd,
            environment: dockerEnv,
            console_resolution: dockerResolution,
          };
        } else if (isVpcs) {
          properties = {
            ...(vpcsStartupScript.trim() ? { startup_script: vpcsStartupScript } : { startup_script: "" }),
          };
        } else if (isSwitch) {
          properties = { ports_mapping: switchPorts };
        } else if (isHub) {
          properties = { ports_mapping: hubPorts };
        } else if (isCloud) {
          properties = { ports_mapping: cloudPorts };
        }
      }

      const cleanedCustomAdapters = customAdapters
        .filter((ca) => ca.adapter_type || ca.mac_address || ca.port_name)
        .map((ca) => {
          const obj: Record<string, any> = { adapter_number: Number(ca.adapter_number) };
          if (ca.adapter_type?.trim()) obj.adapter_type = ca.adapter_type.trim();
          if (ca.mac_address?.trim()) obj.mac_address = ca.mac_address.trim();
          if (ca.port_name?.trim()) obj.port_name = ca.port_name.trim();
          return obj;
        });

      await onSaveConfig(node.nodeId, {
        name: name.trim() || node.name,
        consoleType,
        consoleAutoStart,
        symbol: symbol.trim() || undefined,
        locked,
        z: Math.round(Number(posZ) || 1),
        x: Math.round(Number(posX) || 0),
        y: Math.round(Number(posY) || 0),
        customAdapters: !isRunning && isQemu ? cleanedCustomAdapters : undefined,
        properties,
      });
      onClose();
    } catch (err: any) {
      setError(err?.message || "No se pudo guardar la configuración en GNS3.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={!!node}
      onClose={onClose}
      title={node ? `Configurar Nodo GNS3: ${node.name}` : "Configurar Nodo GNS3"}
      subtitle={node ? `Tipo: ${node.nodeType} · ID: ${node.nodeId.slice(0, 8)}...` : undefined}
      icon={<Settings2 className="h-4.5 w-4.5 text-signal" />}
      size="xl"
      borderTone="signal"
      bodyClassName="p-0 flex flex-col overflow-hidden"
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} loading={saving}>
            <Save className="h-3.5 w-3.5" />
            {saving ? "Aplicando en GNS3..." : "Guardar en GNS3"}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="flex flex-1 min-h-0 flex-col overflow-hidden">
        {/* Running Warning */}
        {isRunning && node && (
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/30 bg-amber-950/30 px-5 py-2.5 text-xs text-amber-200">
            <span className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
              Nodo encendido: solo puedes cambiar nombre y consola. Para agregar puertos o editar hardware, detenlo primero.
            </span>
            <button
              type="button"
              onClick={() => onStopNode(node)}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-500/50 bg-rose-500/15 px-3 py-1 font-mono text-[11px] font-bold text-rose-300 hover:bg-rose-500/25"
            >
              <Square className="h-3 w-3" /> Detener Nodo
            </button>
          </div>
        )}

        {/* Section Tabs */}
        <div className="shrink-0 flex flex-wrap gap-1 border-b border-slate-800 bg-[#070b14] px-5 py-2 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTab("general")}
            className={`rounded-lg px-3 py-1.5 transition ${
              tab === "general" ? "bg-signal text-ink-950 font-bold" : "text-slate-400 hover:text-white"
            }`}
          >
            General y Consola
          </button>
          <button
            type="button"
            onClick={() => setTab("network")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
              tab === "network" ? "bg-signal text-ink-950 font-bold" : "text-slate-400 hover:text-white"
            }`}
          >
            <Network className="h-3.5 w-3.5" />
            Red y Puertos ({isSwitch ? switchPorts.length : isHub ? hubPorts.length : isCloud ? cloudPorts.length : isQemu ? adapters : isDocker ? dockerAdapters : node?.ports.length ?? 0})
          </button>
          {hasHardwareTab && (
            <button
              type="button"
              onClick={() => setTab("hardware")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                tab === "hardware" ? "bg-signal text-ink-950 font-bold" : "text-slate-400 hover:text-white"
              }`}
            >
              <Cpu className="h-3.5 w-3.5" />
              {isQemu ? "Hardware y QEMU" : isVpcs ? "Startup Script (VPCS)" : `Hardware y ${node?.nodeType?.toUpperCase()}`}
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {tab === "general" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <TextInput
                label="Nombre / Hostname en GNS3"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="py-2 text-xs"
              />

              <SelectInput
                label="Tipo de Consola (Console Type)"
                value={consoleType}
                onChange={(e) => setConsoleType(e.target.value)}
              >
                <option value="telnet">telnet (PuTTY / CLI integrado)</option>
                <option value="ssh">ssh (Secure Shell)</option>
                <option value="vnc">vnc (Escritorio gráfico VNC)</option>
                <option value="spice">spice</option>
                <option value="spice+agent">spice+agent</option>
                <option value="http">http</option>
                <option value="https">https</option>
                <option value="none">none (Sin consola)</option>
              </SelectInput>

              <TextInput
                label="Posición X en Lienzo"
                type="number"
                value={posX}
                onChange={(e) => setPosX(Number(e.target.value))}
              />

              <TextInput
                label="Posición Y en Lienzo"
                type="number"
                value={posY}
                onChange={(e) => setPosY(Number(e.target.value))}
              />

              <SelectInput
                label="Símbolo / Icono GNS3 (`symbol`)"
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
              >
                {GNS3_SYMBOL_PRESETS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </SelectInput>

              <TextInput
                label="Capa Z (`z-index` en Lienzo)"
                type="number"
                value={posZ}
                onChange={(e) => setPosZ(Number(e.target.value) || 1)}
              />

              <label className="sm:col-span-2 inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-[#05080f] px-3.5 py-2.5 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={locked}
                  onChange={(e) => setLocked(e.target.checked)}
                  className="rounded border-slate-700 bg-ink-900 text-amber-400"
                />
                <span>Bloquear posición en el lienzo (`locked`)</span>
              </label>

              <label className="sm:col-span-2 inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-[#05080f] px-3.5 py-2.5 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consoleAutoStart}
                  onChange={(e) => setConsoleAutoStart(e.target.checked)}
                  className="rounded border-slate-700 bg-ink-900 text-signal"
                />
                <span>Iniciar consola automáticamente al encender el dispositivo (`console_auto_start`)</span>
              </label>
            </div>
          )}

          {tab === "network" && (
            <div className="space-y-4">
              {isQemu && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor={`${formId}-adapters`} className="font-mono text-slate-400">
                      Cantidad de Adaptadores / Puertos NIC (1–32)
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isRunning || adapters <= 1}
                        onClick={() => setAdapters((a) => Math.max(1, a - 1))}
                        className="rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 font-mono font-bold text-white hover:border-signal disabled:opacity-40"
                      >
                        -1
                      </button>
                      <input
                        id={`${formId}-adapters`}
                        type="number"
                        min={1}
                        max={32}
                        disabled={isRunning}
                        value={adapters}
                        onChange={(e) => setAdapters(Math.max(1, Math.min(32, Number(e.target.value) || 1)))}
                        className="noc-input flex-1 font-mono text-center"
                      />
                      <button
                        type="button"
                        disabled={isRunning || adapters >= 32}
                        onClick={() => setAdapters((a) => Math.min(32, a + 1))}
                        className="rounded-xl border border-signal/40 bg-signal/15 px-3 py-2 font-mono font-bold text-signal hover:bg-signal/25 disabled:opacity-40"
                      >
                        +1 Puerto
                      </button>
                    </div>
                  </div>

                  <SelectInput
                    label="Tipo de Adaptador NIC"
                    disabled={isRunning}
                    value={adapterType}
                    onChange={(e) => setAdapterType(e.target.value)}
                  >
                    <option value="e1000">e1000 (Intel Gigabit — Recomendado Cisco/FGT)</option>
                    <option value="e1000-82540em">e1000-82540em</option>
                    <option value="virtio-net-pci">virtio-net-pci (Alto rendimiento Linux)</option>
                    <option value="vmxnet3">vmxnet3 (VMware/NX-OS)</option>
                    <option value="rtl8139">rtl8139</option>
                    <option value="pcnet">pcnet</option>
                    <option value="ne2k_pci">ne2k_pci</option>
                  </SelectInput>

                  <TextInput
                    label="Primer Puerto (first_port_name)"
                    disabled={isRunning}
                    value={firstPortName}
                    onChange={(e) => setFirstPortName(e.target.value)}
                    placeholder="Ej: Mgmt0/0 o vacío"
                  />

                  <TextInput
                    label="Formato de Puertos (port_name_format)"
                    disabled={isRunning}
                    value={portNameFormat}
                    onChange={(e) => setPortNameFormat(e.target.value)}
                    placeholder="Ethernet{0} o Gi0/{0}"
                  />

                  <TextInput
                    label="Dirección MAC Base (opcional)"
                    disabled={isRunning}
                    value={macAddress}
                    onChange={(e) => setMacAddress(e.target.value)}
                    placeholder="Auto asignada por GNS3"
                  />

                  <label className="inline-flex items-center gap-2 self-end rounded-xl border border-slate-800 bg-[#05080f] px-3 py-2 text-slate-300">
                    <input
                      type="checkbox"
                      disabled={isRunning}
                      checked={replicateLinkState}
                      onChange={(e) => setReplicateLinkState(e.target.checked)}
                      className="rounded border-slate-700 bg-ink-900 text-signal"
                    />
                    <span>Replicar estado Link Up/Down al emulador</span>
                  </label>

                  {/* Custom Adapters & Real Interface Table */}
                  <div className="sm:col-span-2 rounded-xl border border-slate-800 bg-[#05080f] p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-mono text-xs font-bold text-white">
                          Adaptadores Personalizados e Interfaces Reales (`custom_adapters`)
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Nombres reales reportados por GNS3 (o personaliza nombre/MAC/driver por puerto)
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={isRunning}
                        onClick={() => {
                          const list = Array.from({ length: adapters }, (_, idx) => {
                            const existing = customAdapters.find((c) => c.adapter_number === idx);
                            const realPort = node.ports.find((p) => p.adapterNumber === idx);
                            return (
                              existing || {
                                adapter_number: idx,
                                adapter_type: "",
                                mac_address: "",
                                port_name: realPort?.name || "",
                              }
                            );
                          });
                          setCustomAdapters(list);
                        }}
                        className="rounded-lg border border-signal/40 bg-signal/10 px-2.5 py-1 font-mono text-[10px] font-bold text-signal hover:bg-signal/20 disabled:opacity-40"
                      >
                        Editar Todos ({adapters})
                      </button>
                    </div>

                    <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                      {Array.from({ length: adapters }, (_, idx) => {
                        const realPort = node.ports.find((p) => p.adapterNumber === idx);
                        const custom = customAdapters.find((c) => c.adapter_number === idx);
                        const updateSlot = (patch: Partial<{ adapter_type: string; mac_address: string; port_name: string }>) => {
                          setCustomAdapters((prev) => {
                            const exists = prev.some((c) => c.adapter_number === idx);
                            if (exists) {
                              return prev.map((c) => (c.adapter_number === idx ? { ...c, ...patch } : c));
                            }
                            return [
                              ...prev,
                              {
                                adapter_number: idx,
                                adapter_type: "",
                                mac_address: "",
                                port_name: realPort?.name || "",
                                ...patch,
                              },
                            ];
                          });
                        };

                        return (
                          <div key={idx} className="grid grid-cols-12 gap-1.5 items-center font-mono text-[10px]">
                            <div className="col-span-2 text-slate-400 truncate">
                              NIC {idx} {realPort?.shortName ? `(${realPort.shortName})` : ""}
                            </div>
                            <input
                              disabled={isRunning}
                              aria-label={`Nombre de interfaz NIC ${idx}`}
                              value={custom?.port_name ?? realPort?.name ?? ""}
                              onChange={(e) => updateSlot({ port_name: e.target.value })}
                              placeholder={realPort?.name || `Ethernet${idx}`}
                              className="noc-input noc-input-sm col-span-4 font-mono text-[10px]"
                              title="Nombre de interfaz real (port_name)"
                            />
                            <select
                              disabled={isRunning}
                              aria-label={`Tipo de adaptador NIC ${idx}`}
                              value={custom?.adapter_type || ""}
                              onChange={(e) => updateSlot({ adapter_type: e.target.value })}
                              className="noc-select noc-select-sm col-span-3 font-mono text-[10px]"
                            >
                              <option value="">Heredar ({adapterType})</option>
                              <option value="e1000">e1000</option>
                              <option value="virtio-net-pci">virtio-net-pci</option>
                              <option value="vmxnet3">vmxnet3</option>
                              <option value="rtl8139">rtl8139</option>
                            </select>
                            <input
                              disabled={isRunning}
                              aria-label={`Dirección MAC NIC ${idx}`}
                              value={custom?.mac_address || ""}
                              onChange={(e) => updateSlot({ mac_address: e.target.value })}
                              placeholder="MAC auto"
                              className="noc-input noc-input-sm col-span-3 font-mono text-[10px]"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {isSwitch && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-white">
                      Puertos del Ethernet Switch (VLAN / Access / 802.1Q / QinQ)
                    </span>
                    <button
                      type="button"
                      disabled={isRunning}
                      onClick={addSwitchPort}
                      className="inline-flex items-center gap-1 rounded-xl bg-signal px-3 py-1.5 font-mono text-[11px] font-bold text-ink-950 hover:bg-signal-dim disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" /> Agregar Puerto
                    </button>
                  </div>
                  <div className="space-y-2">
                    {switchPorts.map((sp, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-12 gap-2 items-center rounded-xl border border-slate-800 bg-[#05080f] p-2 font-mono"
                      >
                        <input
                          disabled={isRunning}
                          aria-label={`Nombre puerto switch ${idx + 1}`}
                          value={sp.name}
                          onChange={(e) =>
                            setSwitchPorts((prev) =>
                              prev.map((r, i) => (i === idx ? { ...r, name: e.target.value } : r))
                            )
                          }
                          className="noc-input noc-input-sm col-span-3 font-mono"
                          title="Nombre"
                        />
                        <input
                          type="number"
                          disabled={isRunning}
                          aria-label={`Número de puerto switch ${idx + 1}`}
                          value={sp.port_number}
                          onChange={(e) =>
                            setSwitchPorts((prev) =>
                              prev.map((r, i) =>
                                i === idx ? { ...r, port_number: Number(e.target.value) } : r
                              )
                            )
                          }
                          className="noc-input noc-input-sm col-span-2 font-mono"
                          title="Puerto #"
                        />
                        <select
                          disabled={isRunning}
                          aria-label={`Modo de puerto switch ${idx + 1}`}
                          value={sp.type}
                          onChange={(e) =>
                            setSwitchPorts((prev) =>
                              prev.map((r, i) =>
                                i === idx ? { ...r, type: e.target.value as any } : r
                              )
                            )
                          }
                          className="noc-select noc-select-sm col-span-3 font-mono"
                        >
                          <option value="access">access</option>
                          <option value="dot1q">dot1q (Trunk)</option>
                          <option value="qinq">qinq</option>
                        </select>
                        <input
                          type="number"
                          min={1}
                          max={4094}
                          disabled={isRunning}
                          aria-label={`VLAN ID puerto switch ${idx + 1}`}
                          value={sp.vlan}
                          onChange={(e) =>
                            setSwitchPorts((prev) =>
                              prev.map((r, i) =>
                                i === idx ? { ...r, vlan: Number(e.target.value) || 1 } : r
                              )
                            )
                          }
                          className="noc-input noc-input-sm col-span-2 font-mono"
                          title="VLAN ID"
                        />
                        <button
                          type="button"
                          disabled={isRunning || switchPorts.length <= 1}
                          onClick={() =>
                            setSwitchPorts((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="col-span-2 flex justify-center text-rose-400 hover:text-rose-300 disabled:opacity-30"
                          title="Eliminar puerto"
                          aria-label={`Eliminar puerto ${sp.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {isHub && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-white">Puertos del Ethernet Hub</span>
                    <button
                      type="button"
                      disabled={isRunning}
                      onClick={addHubPort}
                      className="inline-flex items-center gap-1 rounded-xl bg-signal px-3 py-1.5 font-mono text-[11px] font-bold text-ink-950"
                    >
                      <Plus className="h-3.5 w-3.5" /> Agregar Puerto
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {hubPorts.map((hp, idx) => (
                      <div key={idx} className="flex items-center gap-2 rounded-xl border border-slate-800 bg-[#05080f] p-2 font-mono">
                        <input
                          disabled={isRunning}
                          aria-label={`Nombre puerto hub ${idx + 1}`}
                          value={hp.name}
                          onChange={(e) =>
                            setHubPorts((prev) =>
                              prev.map((r, i) => (i === idx ? { ...r, name: e.target.value } : r))
                            )
                          }
                          className="noc-input noc-input-sm flex-1 font-mono"
                        />
                        <button
                          type="button"
                          disabled={isRunning || hubPorts.length <= 1}
                          onClick={() => setHubPorts((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-rose-400 hover:text-rose-300 disabled:opacity-30"
                          aria-label={`Eliminar puerto ${hp.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {isCloud && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-white">Interfaces / Túneles UDP Cloud</span>
                    <button
                      type="button"
                      disabled={isRunning}
                      onClick={addCloudUdpPort}
                      className="inline-flex items-center gap-1 rounded-xl bg-signal px-3 py-1.5 font-mono text-[11px] font-bold text-ink-950 disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" /> Agregar Túnel UDP
                    </button>
                  </div>
                  <div className="space-y-2">
                    {cloudPorts.map((cp, idx) => (
                      <div key={idx} className="rounded-xl border border-slate-800 bg-[#05080f] p-2.5 font-mono text-[11px] space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-white">
                            {cp.name} <span className="text-slate-400">({cp.type})</span>
                          </span>
                          {cp.type === "udp" && (
                            <button
                              type="button"
                              disabled={isRunning}
                              onClick={() => setCloudPorts((prev) => prev.filter((_, i) => i !== idx))}
                              className="text-rose-400 hover:text-rose-300 disabled:opacity-40"
                              aria-label={`Eliminar túnel ${cp.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                        {cp.type === "udp" && (
                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                            <div>
                              <label htmlFor={`${formId}-udp-name-${idx}`} className="block text-[10px] text-slate-400 mb-0.5">
                                Nombre
                              </label>
                              <input
                                id={`${formId}-udp-name-${idx}`}
                                disabled={isRunning}
                                value={cp.name || ""}
                                onChange={(e) =>
                                  setCloudPorts((prev) =>
                                    prev.map((row, i) => (i === idx ? { ...row, name: e.target.value } : row))
                                  )
                                }
                                className="noc-input noc-input-sm font-mono"
                              />
                            </div>
                            <div>
                              <label htmlFor={`${formId}-udp-lport-${idx}`} className="block text-[10px] text-slate-400 mb-0.5">
                                Local Port (lport)
                              </label>
                              <input
                                id={`${formId}-udp-lport-${idx}`}
                                type="number"
                                min={1}
                                max={65535}
                                disabled={isRunning}
                                value={cp.lport ?? 30000}
                                onChange={(e) =>
                                  setCloudPorts((prev) =>
                                    prev.map((row, i) => (i === idx ? { ...row, lport: Number(e.target.value) || 30000 } : row))
                                  )
                                }
                                className="noc-input noc-input-sm font-mono"
                              />
                            </div>
                            <div>
                              <label htmlFor={`${formId}-udp-rhost-${idx}`} className="block text-[10px] text-slate-400 mb-0.5">
                                Remote Host (rhost)
                              </label>
                              <input
                                id={`${formId}-udp-rhost-${idx}`}
                                disabled={isRunning}
                                value={cp.rhost || "127.0.0.1"}
                                onChange={(e) =>
                                  setCloudPorts((prev) =>
                                    prev.map((row, i) => (i === idx ? { ...row, rhost: e.target.value } : row))
                                  )
                                }
                                className="noc-input noc-input-sm font-mono"
                              />
                            </div>
                            <div>
                              <label htmlFor={`${formId}-udp-rport-${idx}`} className="block text-[10px] text-slate-400 mb-0.5">
                                Remote Port (rport)
                              </label>
                              <input
                                id={`${formId}-udp-rport-${idx}`}
                                type="number"
                                min={1}
                                max={65535}
                                disabled={isRunning}
                                value={cp.rport ?? 20000}
                                onChange={(e) =>
                                  setCloudPorts((prev) =>
                                    prev.map((row, i) => (i === idx ? { ...row, rport: Number(e.target.value) || 20000 } : row))
                                  )
                                }
                                className="noc-input noc-input-sm font-mono"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {isIou && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <TextInput
                    label="Adaptadores Ethernet (4 puertos c/u)"
                    type="number"
                    min={0}
                    max={16}
                    disabled={isRunning}
                    value={iouEthAdapters}
                    onChange={(e) => setIouEthAdapters(Math.max(0, Math.min(16, Number(e.target.value) || 0)))}
                  />
                  <TextInput
                    label="Adaptadores Serial (4 puertos c/u)"
                    type="number"
                    min={0}
                    max={16}
                    disabled={isRunning}
                    value={iouSerAdapters}
                    onChange={(e) => setIouSerAdapters(Math.max(0, Math.min(16, Number(e.target.value) || 0)))}
                  />
                </div>
              )}

              {isDocker && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <TextInput
                    label="Cantidad de Adaptadores NIC (1–16)"
                    type="number"
                    min={1}
                    max={16}
                    disabled={isRunning}
                    value={dockerAdapters}
                    onChange={(e) => setDockerAdapters(Math.max(1, Math.min(16, Number(e.target.value) || 1)))}
                  />
                  <SelectInput
                    label="Resolución Consola VNC"
                    disabled={isRunning}
                    value={dockerResolution}
                    onChange={(e) => setDockerResolution(e.target.value)}
                  >
                    <option value="1024x768">1024x768</option>
                    <option value="1280x1024">1280x1024</option>
                    <option value="1920x1080">1920x1080</option>
                    <option value="800x600">800x600</option>
                  </SelectInput>
                </div>
              )}

              {!isQemu && !isSwitch && !isHub && !isCloud && !isIou && !isDocker && node && (
                <div className="rounded-xl border border-slate-800 bg-[#05080f] p-4 text-slate-300 font-mono">
                  Este tipo de nodo ({node.nodeType}) gestiona sus interfaces automáticamente en GNS3 ({node.ports.map((p) => p.name).join(", ") || "sin puertos"}).
                </div>
              )}
            </div>
          )}

          {tab === "hardware" && isIou && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <TextInput
                label="Memoria RAM IOU (MB)"
                type="number"
                min={64}
                disabled={isRunning}
                value={ram}
                onChange={(e) => setRam(Number(e.target.value) || 256)}
              />
              <TextInput
                label="Memoria NVRAM (KB)"
                type="number"
                min={16}
                disabled={isRunning}
                value={iouNvram}
                onChange={(e) => setIouNvram(Number(e.target.value) || 128)}
              />
              <TextInput
                label="Adaptadores Ethernet"
                type="number"
                min={0}
                max={16}
                disabled={isRunning}
                value={iouEthAdapters}
                onChange={(e) => setIouEthAdapters(Math.max(0, Math.min(16, Number(e.target.value) || 0)))}
              />
              <TextInput
                label="Adaptadores Serial"
                type="number"
                min={0}
                max={16}
                disabled={isRunning}
                value={iouSerAdapters}
                onChange={(e) => setIouSerAdapters(Math.max(0, Math.min(16, Number(e.target.value) || 0)))}
              />
              <label className="sm:col-span-2 inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-[#05080f] px-3.5 py-2 text-slate-300">
                <input
                  type="checkbox"
                  disabled={isRunning}
                  checked={iouDefaultValues}
                  onChange={(e) => setIouDefaultValues(e.target.checked)}
                  className="rounded border-slate-700 bg-ink-900 text-signal"
                />
                <span>Usar valores RAM/NVRAM por defecto de IOU (`use_default_iou_values`)</span>
              </label>
            </div>
          )}

          {tab === "hardware" && isDynamips && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <TextInput
                label="Memoria RAM Dynamips (MB)"
                type="number"
                min={64}
                disabled={isRunning}
                value={ram}
                onChange={(e) => setRam(Number(e.target.value) || 256)}
              />
              <TextInput
                label="Memoria NVRAM (KB)"
                type="number"
                min={32}
                disabled={isRunning}
                value={dynNvram}
                onChange={(e) => setDynNvram(Number(e.target.value) || 256)}
              />
              <TextInput
                wrapperClassName="sm:col-span-2"
                label="Valor Idle-PC (opcional)"
                disabled={isRunning}
                value={dynIdlePc}
                onChange={(e) => setDynIdlePc(e.target.value)}
                placeholder="Ej: 0x60608040"
              />
            </div>
          )}

          {tab === "hardware" && isDocker && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <TextInput
                label="Comando de Arranque (start_command)"
                disabled={isRunning}
                value={dockerStartCmd}
                onChange={(e) => setDockerStartCmd(e.target.value)}
                placeholder="/bin/sh"
              />
              <SelectInput
                label="Resolución Consola VNC"
                disabled={isRunning}
                value={dockerResolution}
                onChange={(e) => setDockerResolution(e.target.value)}
              >
                <option value="1024x768">1024x768</option>
                <option value="1280x1024">1280x1024</option>
                <option value="1920x1080">1920x1080</option>
                <option value="800x600">800x600</option>
              </SelectInput>
              <TextareaInput
                wrapperClassName="sm:col-span-2"
                rows={4}
                label="Variables de Entorno (environment — una por línea KEY=VALUE)"
                disabled={isRunning}
                value={dockerEnv}
                onChange={(e) => setDockerEnv(e.target.value)}
                placeholder={"TZ=UTC\nAPP_MODE=lab"}
              />
            </div>
          )}

          {tab === "hardware" && isVpcs && (
            <div className="space-y-3">
              <TextareaInput
                rows={7}
                label="Script de Inicio VPCS (startup_script)"
                disabled={isRunning}
                value={vpcsStartupScript}
                onChange={(e) => setVpcsStartupScript(e.target.value)}
                placeholder={"set pcname PC1\nip 192.168.10.10/24 192.168.10.1\nsave"}
                hint="Comandos ejecutados automáticamente al arrancar el nodo VPCS."
              />
            </div>
          )}

          {tab === "hardware" && isQemu && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor={`${formId}-ram`} className="font-mono text-slate-400">Memoria RAM (MB)</label>
                <div className="flex gap-1.5">
                  <input
                    id={`${formId}-ram`}
                    type="number"
                    min={64}
                    disabled={isRunning}
                    value={ram}
                    onChange={(e) => setRam(Number(e.target.value) || 512)}
                    className="noc-input flex-1 font-mono"
                  />
                  {[512, 1024, 2048, 4096].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      disabled={isRunning}
                      onClick={() => setRam(preset)}
                      className="rounded-lg border border-slate-800 bg-[#05080f] px-2 py-1 font-mono text-[10px] text-slate-300 hover:border-signal disabled:opacity-40"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <TextInput
                label="vCPUs"
                type="number"
                min={1}
                max={16}
                disabled={isRunning}
                value={cpus}
                onChange={(e) => setCpus(Number(e.target.value) || 1)}
              />

              <SelectInput
                label="Interfaz Disco HDA"
                disabled={isRunning}
                value={hdaDiskInterface}
                onChange={(e) => setHdaDiskInterface(e.target.value)}
              >
                <option value="virtio">virtio (Recomendado)</option>
                <option value="ide">ide</option>
                <option value="sata">sata</option>
                <option value="scsi">scsi</option>
                <option value="nvme">nvme</option>
              </SelectInput>

              <SelectInput
                label="Prioridad de Arranque (Boot Priority)"
                disabled={isRunning}
                value={bootPriority}
                onChange={(e) => setBootPriority(e.target.value)}
              >
                <option value="c">HDD (c)</option>
                <option value="cd">HDD luego CD/DVD (cd)</option>
                <option value="d">CD/DVD-ROM (d)</option>
                <option value="cn">HDD luego Red (cn)</option>
              </SelectInput>

              <SelectInput
                label="Acción al Cerrar (on_close)"
                disabled={isRunning}
                value={onCloseAction}
                onChange={(e) => setOnCloseAction(e.target.value)}
              >
                <option value="power_off">Apagar máquina (power_off)</option>
                <option value="shutdown_signal">Señal ACPI (shutdown_signal)</option>
                <option value="save_vm_state">Guardar estado VM (save_vm_state)</option>
              </SelectInput>

              <div className="space-y-1.5">
                <label htmlFor={`${formId}-priority`} className="font-mono text-slate-400">Prioridad de Proceso / CPU Limit (%)</label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    id={`${formId}-priority`}
                    disabled={isRunning}
                    value={processPriority}
                    onChange={(e) => setProcessPriority(e.target.value)}
                    className="noc-select font-mono"
                  >
                    <option value="normal">normal</option>
                    <option value="low">low</option>
                    <option value="high">high</option>
                  </select>
                  <input
                    aria-label="Límite de CPU (%)"
                    type="number"
                    min={0}
                    max={800}
                    disabled={isRunning}
                    value={cpuThrottling}
                    onChange={(e) => setCpuThrottling(Number(e.target.value) || 0)}
                    className="noc-input font-mono"
                    title="0 = sin límite"
                  />
                </div>
              </div>

              <TextInput
                wrapperClassName="sm:col-span-2"
                label="Opciones QEMU Adicionales (options)"
                disabled={isRunning}
                value={qemuOptions}
                onChange={(e) => setQemuOptions(e.target.value)}
                placeholder="Ej: -nographic -cpu host"
              />

              <label className="sm:col-span-2 inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-[#05080f] px-3.5 py-2 text-slate-300">
                <input
                  type="checkbox"
                  disabled={isRunning}
                  checked={linkedClone}
                  onChange={(e) => setLinkedClone(e.target.checked)}
                  className="rounded border-slate-700 bg-ink-900 text-signal"
                />
                <span>Usar Linked Clone (`linked_clone`)</span>
              </label>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3 font-mono text-rose-300">
              {error}
            </div>
          )}
        </div>

        {/* Body end */}
      </form>
    </Modal>
  );
}

"use client";

import React, { useId, useState } from "react";
import {
  Calculator,
  Binary,
  Layers,
  Shuffle,
  Compass,
  Table as TableIcon,
  Sliders,
  Plus,
  Trash2,
  Copy,
  RotateCcw,
  ArrowLeftRight,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import {
  isValidIpv4,
  isValidSubnetMask,
  tryCalculateSubnet,
  calculateVLSM,
  getWildcard,
  wildcardToMask,
  maskToCidr,
  summarizeRoutes,
  formatIPv6,
  macToEUI64,
  macToEui64,
  cidrToMask,
  cidrToWildcard,
  toBinaryString,
  longToIp,
  SUBNET_TABLE,
  SubnetTableRow,
  VLSMSubnetAllocated,
} from "@/lib/subnet-utils";
import { copyToClipboard } from "@/lib/clipboard";
import { notifyToast } from "@/lib/toast";
import { Badge, Button, Panel, TextInput, TextareaInput } from "@/components/ui";

type CalculatorTab =
  | "subnet"
  | "vlsm"
  | "cidr"
  | "wildcard"
  | "summarization"
  | "ipv6"
  | "binary"
  | "table";

const DEFAULT_VLSM_BASE = "172.16.0.0/16";
const DEFAULT_VLSM_REQS = [
  { id: "1", name: "LAN_Ingenieria", hostsNeeded: 120 },
  { id: "2", name: "LAN_Ventas", hostsNeeded: 60 },
  { id: "3", name: "LAN_Servidores", hostsNeeded: 25 },
  { id: "4", name: "WAN_Enlace_1", hostsNeeded: 2 },
  { id: "5", name: "WAN_Enlace_2", hostsNeeded: 2 },
];
const DEFAULT_SUMMARY_INPUT =
  "192.168.0.0/24\n192.168.1.0/24\n192.168.2.0/24\n192.168.3.0/24";

export function NetworkCalculators() {
  const baseId = useId();
  const [activeTab, setActiveTab] = useState<CalculatorTab>("subnet");

  // 1. Subnet state
  const [subnetIp, setSubnetIp] = useState("192.168.10.15");
  const [subnetCidr, setSubnetCidr] = useState(24);
  const isSubnetIpValid = isValidIpv4(subnetIp);
  const subnetResult = tryCalculateSubnet(subnetIp, subnetCidr);

  // 2. VLSM state
  const [vlsmBase, setVlsmBase] = useState(DEFAULT_VLSM_BASE);
  const [vlsmReqs, setVlsmReqs] = useState<{ id: string; name: string; hostsNeeded: number }[]>(
    () => DEFAULT_VLSM_REQS.map((r) => ({ ...r }))
  );

  const vlsmParts = vlsmBase.trim().split("/");
  const baseNet = vlsmParts[0] || "";
  const baseCidrRaw = vlsmParts.length === 2 ? vlsmParts[1] : "";
  const isBaseCidrFormatValid = /^\d{1,2}$/.test(baseCidrRaw);
  const parsedBaseCidr = isBaseCidrFormatValid ? parseInt(baseCidrRaw, 10) : NaN;
  const vlsmBaseError =
    vlsmParts.length !== 2
      ? "Formato requerido: IP/CIDR (ej. 172.16.0.0/16)"
      : !isValidIpv4(baseNet)
        ? "Dirección IPv4 base no válida"
        : !Number.isInteger(parsedBaseCidr) || parsedBaseCidr < 0 || parsedBaseCidr > 30
          ? "El prefijo CIDR base debe estar entre /0 y /30"
          : undefined;

  const vlsmResult = !vlsmBaseError
    ? calculateVLSM(baseNet, parsedBaseCidr, vlsmReqs)
    : {
        allocated: [],
        totalUsed: 0,
        totalAvailable: 0,
        overflow: true,
        error: vlsmBaseError,
      };

  // 3. Wildcard state (bidirectional)
  const [wildcardMode, setWildcardMode] = useState<"mask-to-wildcard" | "wildcard-to-mask">(
    "mask-to-wildcard"
  );
  const [wildcardInput, setWildcardInput] = useState("255.255.255.192");
  const isWildcardInputValid =
    wildcardMode === "mask-to-wildcard"
      ? isValidSubnetMask(wildcardInput)
      : wildcardToMask(wildcardInput) !== null;
  const wildcardError = !isWildcardInputValid
    ? wildcardMode === "mask-to-wildcard"
      ? "Introduce una máscara contigua válida (ej. 255.255.255.192)"
      : "Introduce una wildcard contigua válida (ej. 0.0.0.63)"
    : undefined;
  const computedWildcard =
    wildcardMode === "mask-to-wildcard"
      ? isWildcardInputValid
        ? getWildcard(wildcardInput.trim())
        : null
      : wildcardToMask(wildcardInput);
  const wildcardCidr =
    isWildcardInputValid && computedWildcard
      ? maskToCidr(
          wildcardMode === "mask-to-wildcard" ? wildcardInput.trim() : computedWildcard
        )
      : null;

  // 4. Summarization state
  const [summaryInput, setSummaryInput] = useState(DEFAULT_SUMMARY_INPUT);
  const summaryList = summaryInput
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  const summaryResult = summarizeRoutes(summaryList);

  // 5. IPv6 / EUI-64 + formatIPv6 analyzer state
  const [macInput, setMacInput] = useState("00:1A:2B:3C:4D:5E");
  const [ipv6Prefix, setIpv6Prefix] = useState("2001:db8:acad:1::");
  const eui64Full = macToEUI64(macInput, ipv6Prefix);
  const eui64Details = macToEui64(macInput, ipv6Prefix);
  const isMacError = eui64Full.startsWith("MAC inválida") ? eui64Full : undefined;
  const isPrefixError = eui64Full.startsWith("Prefijo IPv6 inválido") ? eui64Full : undefined;

  const [ipv6AnalyzeInput, setIpv6AnalyzeInput] = useState(
    "2001:0db8:0000:0000:0000:ff00:0042:8329"
  );
  const ipv6Info = formatIPv6(ipv6AnalyzeInput);
  const ipv6AnalyzeError =
    ipv6Info.type === "Inválida" ? "Introduce una dirección IPv6 válida (ej. 2001:db8::1)" : undefined;

  // 6. Binary state
  const [binaryIp, setBinaryIp] = useState("192.168.1.1");
  const isBinaryIpValid = isValidIpv4(binaryIp);
  const octets = isBinaryIpValid
    ? binaryIp
        .trim()
        .split(".")
        .map((o) => parseInt(o, 10))
    : null;

  const handleCopy = async (value: string, label: string) => {
    const ok = await copyToClipboard(value);
    if (ok) {
      notifyToast(`${label} copiado al portapapeles`, "success", 2000);
    } else {
      notifyToast("No se pudo copiar al portapapeles", "error", 2400);
    }
  };

  const handleToggleBinaryBit = (octetIndex: number, bitIndex: number) => {
    if (!octets) return;
    const nextOctets = [...octets];
    const bitMask = 1 << (7 - bitIndex);
    nextOctets[octetIndex] = nextOctets[octetIndex] ^ bitMask;
    setBinaryIp(nextOctets.join("."));
  };

  const tabs: { id: CalculatorTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "subnet", label: "1. Subredes IPv4", icon: Calculator },
    { id: "vlsm", label: "2. Planificador VLSM", icon: Layers },
    { id: "cidr", label: "3. Calculadora CIDR", icon: Sliders },
    { id: "wildcard", label: "4. Wildcard (OSPF/ACL)", icon: Compass },
    { id: "summarization", label: "5. Sumarización", icon: Shuffle },
    { id: "ipv6", label: "6. IPv6 y EUI-64", icon: Binary },
    { id: "binary", label: "7. IP a Binario", icon: Binary },
    { id: "table", label: "8. Tabla de Subneteo", icon: TableIcon },
  ];

  const cidrUsableHosts =
    subnetCidr === 32
      ? 1
      : subnetCidr === 31
        ? 2
        : Math.max(0, Math.pow(2, 32 - subnetCidr) - 2);

  const vlsmUsagePct =
    vlsmResult.totalAvailable > 0
      ? Math.min(100, Math.round((vlsmResult.totalUsed / vlsmResult.totalAvailable) * 100))
      : 0;

  return (
    <div className="space-y-6">
      {/* Responsive Tab Bar */}
      <div
        role="tablist"
        aria-label="Calculadoras de red"
        className="flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-slate-800/90 bg-[#05080f] p-1.5 shadow-panel md:flex-wrap"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-[background-color,border-color,color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal ${
                isActive
                  ? "border border-signal/45 bg-signal/15 text-signal shadow-glow"
                  : "border border-transparent text-slate-300 hover:bg-ink-900 hover:text-white"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 1. CALCULADORA DE SUBREDES IPV4 */}
      {activeTab === "subnet" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Panel className="lg:col-span-1 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold text-white flex items-center gap-2">
                <Calculator className="h-4 w-4 text-signal" />
                Parámetros de Entrada
              </h2>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => {
                  setSubnetIp("192.168.10.15");
                  setSubnetCidr(24);
                }}
                title="Restablecer valores por defecto"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
            </div>

            <TextInput
              id={`${baseId}-subnet-ip`}
              label="Dirección IPv4"
              value={subnetIp}
              onChange={(e) => setSubnetIp(e.target.value)}
              placeholder="192.168.10.15"
              error={!isSubnetIpValid ? "Dirección IPv4 inválida (usa formato x.x.x.x de 0 a 255)" : undefined}
            />

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-slate-300">
                <label htmlFor={`${baseId}-subnet-cidr`}>Prefijo CIDR</label>
                <span className="font-mono tabular-nums text-signal font-bold">/{subnetCidr}</span>
              </div>
              <input
                id={`${baseId}-subnet-cidr`}
                type="range"
                min={1}
                max={32}
                value={subnetCidr}
                onChange={(e) => setSubnetCidr(parseInt(e.target.value, 10))}
                className="w-full accent-[#38f0c8]"
              />
              <div className="flex justify-between text-[10px] font-mono tabular-nums text-slate-400">
                <span>/1</span>
                <span>/8</span>
                <span>/16</span>
                <span>/24</span>
                <span>/32</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {[8, 16, 22, 24, 26, 28, 30, 31, 32].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setSubnetCidr(preset)}
                  className={`rounded-lg border px-2 py-1 font-mono text-[11px] tabular-nums transition-colors ${
                    subnetCidr === preset
                      ? "border-signal/50 bg-signal/15 text-signal font-bold"
                      : "border-slate-800 bg-[#05080f] text-slate-300 hover:border-slate-600"
                  }`}
                >
                  /{preset}
                </button>
              ))}
            </div>

            <Panel variant="well" className="p-3 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Máscara decimal</span>
                <strong className="text-white font-mono tabular-nums">{cidrToMask(subnetCidr)}</strong>
              </div>
              {subnetResult && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Clase histórica</span>
                    <span className="text-slate-200 font-mono">{subnetResult.ipClass}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Número mágico</span>
                    <span className="text-signal font-mono tabular-nums font-semibold">
                      {subnetResult.magicNumber}
                    </span>
                  </div>
                </>
              )}
            </Panel>
          </Panel>

          <Panel className="lg:col-span-2 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold text-white">
                Resultados de Cálculo de Subred
              </h2>
              {subnetResult && (
                <div className="flex items-center gap-2">
                  <Badge tone="info">{subnetResult.ipType}</Badge>
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() =>
                      handleCopy(
                        `Red: ${subnetResult.network}/${subnetResult.cidr}\nMáscara: ${subnetResult.mask}\nWildcard: ${subnetResult.wildcard}\nRango: ${subnetResult.firstHost} - ${subnetResult.lastHost}\nBroadcast: ${subnetResult.broadcast}\nHosts útiles: ${subnetResult.usableHosts}`,
                        "Resumen de subred"
                      )
                    }
                  >
                    <Copy className="h-3 w-3" />
                    Copiar resumen
                  </Button>
                </div>
              )}
            </div>

            {subnetResult ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <Panel variant="well" className="p-3.5 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-slate-400">Dirección de Red</span>
                    <button
                      type="button"
                      aria-label="Copiar dirección de red"
                      onClick={() =>
                        handleCopy(`${subnetResult.network}/${subnetResult.cidr}`, "Red")
                      }
                      className="text-slate-400 hover:text-signal transition-colors"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="text-base font-bold font-mono tabular-nums text-signal">
                    {subnetResult.network}/{subnetResult.cidr}
                  </div>
                </Panel>

                <Panel variant="well" className="p-3.5 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-slate-400">Dirección de Broadcast</span>
                    <button
                      type="button"
                      aria-label="Copiar broadcast"
                      onClick={() => handleCopy(subnetResult.broadcast, "Broadcast")}
                      className="text-slate-400 hover:text-signal transition-colors"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="text-base font-bold font-mono tabular-nums text-amber-300">
                    {subnetResult.broadcast}
                  </div>
                </Panel>

                <Panel variant="well" className="p-3.5 space-y-1">
                  <div className="text-[11px] text-slate-400">Primer Host Utilizable</div>
                  <div className="text-sm font-semibold font-mono tabular-nums text-slate-100">
                    {subnetResult.firstHost}
                  </div>
                </Panel>

                <Panel variant="well" className="p-3.5 space-y-1">
                  <div className="text-[11px] text-slate-400">Último Host Utilizable</div>
                  <div className="text-sm font-semibold font-mono tabular-nums text-slate-100">
                    {subnetResult.lastHost}
                  </div>
                </Panel>

                <Panel variant="well" className="p-3.5 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-slate-400">Máscara Wildcard (OSPF/ACL)</span>
                    <button
                      type="button"
                      aria-label="Copiar wildcard"
                      onClick={() => handleCopy(subnetResult.wildcard, "Wildcard")}
                      className="text-slate-400 hover:text-signal transition-colors"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="text-sm font-mono tabular-nums text-slate-200">
                    {subnetResult.wildcard}
                  </div>
                </Panel>

                <Panel variant="well" className="p-3.5 space-y-1">
                  <div className="text-[11px] text-slate-400">
                    Capacidad ({subnetResult.cidr >= 31 ? "RFC 3021 / Host" : "2^h - 2"})
                  </div>
                  <div className="text-sm font-bold font-mono tabular-nums text-emerald-300">
                    {subnetResult.usableHosts.toLocaleString()} útiles{" "}
                    <span className="text-slate-400 font-normal">
                      / {subnetResult.totalHosts.toLocaleString()} totales
                    </span>
                  </div>
                </Panel>

                <Panel variant="well" className="sm:col-span-2 p-3.5 space-y-1.5 font-mono text-xs tabular-nums">
                  <div className="text-[11px] text-slate-400 font-sans font-medium">
                    Desglose Binario
                  </div>
                  <div className="text-slate-400">
                    IP:   <span className="text-white">{subnetResult.binaryIp}</span>
                  </div>
                  <div className="text-slate-400">
                    Mask: <span className="text-signal">{subnetResult.binaryMask}</span>
                  </div>
                  <div className="text-slate-400">
                    Net:  <span className="text-emerald-300">{subnetResult.binaryNetwork}</span>
                  </div>
                  <div className="text-slate-400">
                    Bcst: <span className="text-amber-300">{subnetResult.binaryBroadcast}</span>
                  </div>
                </Panel>
              </div>
            ) : (
              <div
                role="alert"
                className="flex items-center gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-200"
              >
                <AlertTriangle className="h-4 w-4 text-rose-300 shrink-0" />
                <span>
                  Introduce una dirección IPv4 válida (4 octetos entre 0 y 255) para calcular la subred.
                </span>
              </div>
            )}
          </Panel>
        </div>
      )}

      {/* 2. PLANIFICADOR VLSM */}
      {activeTab === "vlsm" && (
        <Panel className="p-5 space-y-6">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-sm font-bold text-white flex items-center gap-2">
                <Layers className="h-4 w-4 text-signal" />
                Planificador de Subredes con Máscara de Longitud Variable (VLSM)
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Alinea automáticamente el bloque base a su frontera de red y asigna bloques de mayor a menor demanda.
              </p>
            </div>

            <div className="flex flex-wrap items-start gap-2">
              <TextInput
                id={`${baseId}-vlsm-base`}
                label="Bloque Base (IP/CIDR)"
                controlSize="sm"
                wrapperClassName="w-48"
                value={vlsmBase}
                onChange={(e) => setVlsmBase(e.target.value)}
                error={vlsmBaseError}
              />
              <div className="flex items-center gap-2 pt-5">
                <Button
                  variant="outline"
                  size="xs"
                  disabled={vlsmResult.allocated.length === 0}
                  onClick={() => {
                    const lines = vlsmResult.allocated.map(
                      (s) =>
                        `${s.name}: ${s.network}/${s.cidr} (${s.mask}) | Rango: ${s.firstHost}-${s.lastHost} | Bcst: ${s.broadcast}`
                    );
                    handleCopy(lines.join("\n"), "Tabla VLSM");
                  }}
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copiar plan
                </Button>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => {
                    setVlsmBase(DEFAULT_VLSM_BASE);
                    setVlsmReqs(DEFAULT_VLSM_REQS.map((r) => ({ ...r })));
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </Button>
              </div>
            </div>
          </div>

          {/* Lista de requerimientos */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-300">Subredes Requeridas</span>
              {!vlsmBaseError && (
                <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
                  <span className="text-slate-400">
                    Uso:{" "}
                    <strong className={vlsmResult.overflow ? "text-rose-300" : "text-white"}>
                      {vlsmResult.totalUsed.toLocaleString()}
                    </strong>{" "}
                    / {vlsmResult.totalAvailable.toLocaleString()} IPs ({vlsmUsagePct}%)
                  </span>
                  <Badge tone={vlsmResult.overflow ? "danger" : "success"}>
                    {vlsmResult.overflow ? "Desbordamiento" : "Capacidad OK"}
                  </Badge>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {vlsmReqs.map((req, idx) => (
                <Panel
                  variant="well"
                  key={req.id}
                  className="flex items-center justify-between gap-2 p-3"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <input
                      type="text"
                      aria-label={`Nombre de subred ${idx + 1}`}
                      value={req.name}
                      onChange={(e) => {
                        const copy = [...vlsmReqs];
                        copy[idx] = { ...copy[idx], name: e.target.value };
                        setVlsmReqs(copy);
                      }}
                      className="w-full bg-transparent text-xs font-semibold text-white focus:outline-none focus:text-signal"
                    />
                    <div className="flex items-center gap-2 text-[11px] text-slate-400">
                      <label htmlFor={`${baseId}-vlsm-hosts-${req.id}`}>Hosts:</label>
                      <input
                        id={`${baseId}-vlsm-hosts-${req.id}`}
                        type="number"
                        min={1}
                        value={req.hostsNeeded}
                        onChange={(e) => {
                          const parsed = parseInt(e.target.value, 10);
                          const copy = [...vlsmReqs];
                          copy[idx] = {
                            ...copy[idx],
                            hostsNeeded: Number.isFinite(parsed) && parsed >= 1 ? parsed : 1,
                          };
                          setVlsmReqs(copy);
                        }}
                        className="noc-input noc-input-sm w-20 px-2 py-0.5 font-mono tabular-nums text-signal"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Eliminar subred ${req.name}`}
                    onClick={() => setVlsmReqs(vlsmReqs.filter((_, i) => i !== idx))}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-300 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </Panel>
              ))}

              <button
                type="button"
                onClick={() =>
                  setVlsmReqs([
                    ...vlsmReqs,
                    {
                      id: String(Date.now()),
                      name: `Subred_${vlsmReqs.length + 1}`,
                      hostsNeeded: 30,
                    },
                  ])
                }
                className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-700 p-3 text-xs font-semibold text-slate-300 hover:border-signal hover:text-signal transition-colors"
              >
                <Plus className="h-4 w-4" />
                Agregar Subred
              </button>
            </div>
          </div>

          {/* Alerta de desbordamiento o error */}
          {vlsmResult.error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-200"
            >
              <AlertTriangle className="h-4 w-4 text-rose-300 shrink-0 mt-0.5" />
              <span>{vlsmResult.error}</span>
            </div>
          )}

          {/* Tabla de asignación VLSM */}
          {vlsmResult.allocated.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-ink-800">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="border-b border-ink-800 bg-[#04070e] font-mono text-[11px] text-slate-400">
                  <tr>
                    <th className="py-2.5 px-3">Subred</th>
                    <th className="py-2.5 px-3">Hosts Req.</th>
                    <th className="py-2.5 px-3">Hosts Asig.</th>
                    <th className="py-2.5 px-3">Dirección de Red</th>
                    <th className="py-2.5 px-3">Rango Utilizable</th>
                    <th className="py-2.5 px-3">Broadcast</th>
                    <th className="py-2.5 px-3">Máscara / CIDR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-800/60 font-mono text-xs tabular-nums">
                  {vlsmResult.allocated.map((sub: VLSMSubnetAllocated, i: number) => (
                    <tr key={i} className="hover:bg-ink-800/40">
                      <td className="py-2.5 px-3 font-sans font-bold text-white">{sub.name}</td>
                      <td className="py-2.5 px-3 text-slate-300">{sub.hostsNeeded}</td>
                      <td className="py-2.5 px-3 text-emerald-300 font-semibold">
                        {sub.allocatedHosts}
                      </td>
                      <td className="py-2.5 px-3 text-signal font-bold">{sub.network}</td>
                      <td className="py-2.5 px-3 text-slate-200">
                        {sub.firstHost} - {sub.lastHost}
                      </td>
                      <td className="py-2.5 px-3 text-amber-300">{sub.broadcast}</td>
                      <td className="py-2.5 px-3 text-slate-300">
                        {sub.mask} (/{sub.cidr})
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}

      {/* 3. CALCULADORA CIDR */}
      {activeTab === "cidr" && (
        <Panel className="p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-sm font-bold text-white flex items-center gap-2">
                <Sliders className="h-4 w-4 text-signal" />
                Conversor y Equivalencias CIDR
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Deslice el prefijo CIDR (/0 a /32) para obtener al instante máscara, wildcard y capacidad real.
              </p>
            </div>
            <Button variant="ghost" size="xs" onClick={() => setSubnetCidr(24)}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset (/24)
            </Button>
          </div>

          <div className="max-w-lg space-y-3">
            <div className="flex items-center justify-between text-xs font-mono">
              <label htmlFor={`${baseId}-cidr-range`} className="text-slate-300">
                Prefijo Seleccionado:
              </label>
              <span className="text-signal text-lg font-bold tabular-nums">/{subnetCidr}</span>
            </div>
            <input
              id={`${baseId}-cidr-range`}
              type="range"
              min={0}
              max={32}
              value={subnetCidr}
              onChange={(e) => setSubnetCidr(parseInt(e.target.value, 10))}
              className="w-full accent-[#38f0c8]"
            />
            <div className="flex flex-wrap gap-1.5">
              {[0, 8, 16, 20, 24, 26, 28, 30, 31, 32].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setSubnetCidr(preset)}
                  className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] tabular-nums transition-colors ${
                    subnetCidr === preset
                      ? "border-signal/50 bg-signal/15 text-signal font-bold"
                      : "border-slate-800 bg-[#05080f] text-slate-300 hover:border-slate-600"
                  }`}
                >
                  /{preset}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-1">
            <Panel variant="well" className="p-3.5 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">Máscara Decimal</span>
                <button
                  type="button"
                  aria-label="Copiar máscara"
                  onClick={() => handleCopy(cidrToMask(subnetCidr), "Máscara")}
                  className="text-slate-400 hover:text-signal transition-colors"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="text-sm font-mono tabular-nums font-bold text-white">
                {cidrToMask(subnetCidr)}
              </div>
            </Panel>

            <Panel variant="well" className="p-3.5 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">Wildcard Mask</span>
                <button
                  type="button"
                  aria-label="Copiar wildcard"
                  onClick={() => handleCopy(cidrToWildcard(subnetCidr), "Wildcard")}
                  className="text-slate-400 hover:text-signal transition-colors"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="text-sm font-mono tabular-nums font-bold text-signal">
                {cidrToWildcard(subnetCidr)}
              </div>
            </Panel>

            <Panel variant="well" className="p-3.5 space-y-1">
              <div className="text-[11px] text-slate-400">Total de IPs (2^(32 - CIDR))</div>
              <div className="text-sm font-mono tabular-nums font-bold text-amber-300">
                {Math.pow(2, 32 - subnetCidr).toLocaleString()}
              </div>
            </Panel>

            <Panel variant="well" className="p-3.5 space-y-1">
              <div className="text-[11px] text-slate-400">
                Hosts Utilizables {subnetCidr >= 31 ? "(RFC 3021 / Host)" : ""}
              </div>
              <div className="text-sm font-mono tabular-nums font-bold text-emerald-300">
                {cidrUsableHosts.toLocaleString()}
              </div>
            </Panel>
          </div>
        </Panel>
      )}

      {/* 4. WILDCARD MASK CALCULATOR */}
      {activeTab === "wildcard" && (
        <Panel className="p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-sm font-bold text-white flex items-center gap-2">
                <Compass className="h-4 w-4 text-signal" />
                Conversor Bidireccional Máscara / Wildcard (OSPF y ACLs)
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Calcula la wildcard invertida desde una máscara de subred o recupera la máscara y CIDR desde una wildcard.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="xs"
                onClick={() => {
                  const nextMode =
                    wildcardMode === "mask-to-wildcard"
                      ? "wildcard-to-mask"
                      : "mask-to-wildcard";
                  setWildcardMode(nextMode);
                  if (computedWildcard) {
                    setWildcardInput(computedWildcard);
                  } else {
                    setWildcardInput(
                      nextMode === "mask-to-wildcard" ? "255.255.255.192" : "0.0.0.63"
                    );
                  }
                }}
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                {wildcardMode === "mask-to-wildcard"
                  ? "Máscara -> Wildcard"
                  : "Wildcard -> Máscara"}
              </Button>
              <Button
                variant="ghost"
                size="xs"
                onClick={() =>
                  setWildcardInput(
                    wildcardMode === "mask-to-wildcard" ? "255.255.255.192" : "0.0.0.63"
                  )
                }
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
            </div>
          </div>

          <div className="max-w-md">
            <TextInput
              id={`${baseId}-wildcard-mask`}
              label={
                wildcardMode === "mask-to-wildcard"
                  ? "Máscara de Subred"
                  : "Máscara Wildcard (OSPF / ACL)"
              }
              value={wildcardInput}
              onChange={(e) => setWildcardInput(e.target.value)}
              placeholder={
                wildcardMode === "mask-to-wildcard" ? "255.255.255.192" : "0.0.0.63"
              }
              error={wildcardError}
            />
          </div>

          {computedWildcard && wildcardCidr !== null ? (
            <Panel variant="well" className="p-4 font-mono text-xs tabular-nums space-y-2.5">
              <div className="text-slate-400">  255.255.255.255 (Base de cálculo)</div>
              <div className="text-slate-300">
                - {wildcardInput.trim()} (
                {wildcardMode === "mask-to-wildcard" ? "Máscara de subred" : "Máscara wildcard"})
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-2.5">
                <div className="text-signal font-bold text-sm">
                  = {computedWildcard}{" "}
                  <span className="text-slate-300 font-normal">
                    (/{wildcardCidr} ·{" "}
                    {wildcardMode === "mask-to-wildcard"
                      ? "Wildcard OSPF/ACL"
                      : "Máscara de subred"}
                    )
                  </span>
                </div>
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() =>
                    handleCopy(
                      computedWildcard,
                      wildcardMode === "mask-to-wildcard" ? "Wildcard" : "Máscara"
                    )
                  }
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copiar
                </Button>
              </div>
            </Panel>
          ) : (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-200"
            >
              <AlertTriangle className="h-4 w-4 text-rose-300 shrink-0" />
              <span>{wildcardError}</span>
            </div>
          )}
        </Panel>
      )}

      {/* 5. SUMARIZACIÓN DE RUTAS */}
      {activeTab === "summarization" && (
        <Panel className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-sm font-bold text-white flex items-center gap-2">
                <Shuffle className="h-4 w-4 text-signal" />
                Sumarización de Rutas (Supernetting)
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Introduce prefijos IPv4 (uno por línea, con o sin /CIDR) para calcular la ruta sumarizada mínima.
              </p>
            </div>
            <Button
              variant="ghost"
              size="xs"
              onClick={() => setSummaryInput(DEFAULT_SUMMARY_INPUT)}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TextareaInput
              id={`${baseId}-summary-list`}
              label="Subredes a sumarizar"
              rows={6}
              value={summaryInput}
              onChange={(e) => setSummaryInput(e.target.value)}
              error={summaryResult.error}
              hint="Ejemplo: 10.0.0.0/8 o 192.168.1.0/24"
            />

            <Panel variant="well" className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300">
                  Ruta Sumarizada Calculada
                </span>
                {summaryResult.routesCovered.length > 0 && (
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => handleCopy(summaryResult.summaryRoute, "Ruta sumarizada")}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copiar
                  </Button>
                )}
              </div>

              {summaryResult.routesCovered.length > 0 ? (
                <div className="space-y-2">
                  <div className="text-lg font-bold font-mono tabular-nums text-signal">
                    {summaryResult.summaryRoute}
                  </div>
                  <div className="text-xs font-mono tabular-nums text-slate-300">
                    Máscara de Red:{" "}
                    <strong className="text-white">{summaryResult.summaryMask}</strong>
                  </div>
                  <div className="text-xs font-mono tabular-nums text-slate-300">
                    Prefijo Común: /{summaryResult.summaryCidr}
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-emerald-300 pt-1">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      Resume {summaryResult.routesCovered.length}{" "}
                      {summaryResult.routesCovered.length === 1 ? "ruta válida" : "rutas válidas"} en
                      una sola entrada.
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  Introduce al menos una ruta IPv4 válida para calcular la sumarización.
                </p>
              )}
            </Panel>
          </div>
        </Panel>
      )}

      {/* 6. IPV6 & EUI-64 */}
      {activeTab === "ipv6" && (
        <div className="space-y-6">
          <Panel className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-sm font-bold text-white flex items-center gap-2">
                  <Binary className="h-4 w-4 text-signal" />
                  Generador de Direcciones IPv6 mediante EUI-64
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Convierte una MAC de 48 bits en un ID de interfaz de 64 bits (insertando FFFE e invirtiendo el bit U/L) y normaliza cualquier prefijo /64.
                </p>
              </div>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => {
                  setMacInput("00:1A:2B:3C:4D:5E");
                  setIpv6Prefix("2001:db8:acad:1::");
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <TextInput
                id={`${baseId}-mac-input`}
                label="Dirección MAC de 48 bits"
                value={macInput}
                onChange={(e) => setMacInput(e.target.value)}
                placeholder="00:1A:2B:3C:4D:5E"
                error={isMacError}
              />
              <TextInput
                id={`${baseId}-ipv6-prefix`}
                label="Prefijo IPv6 /64"
                value={ipv6Prefix}
                onChange={(e) => setIpv6Prefix(e.target.value)}
                placeholder="fe80:: o 2001:db8::"
                error={isPrefixError}
              />
            </div>

            {!isMacError && !isPrefixError ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <Panel variant="well" className="sm:col-span-2 p-3.5 space-y-1 font-mono text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-sans">Dirección IPv6 EUI-64 (RFC 5952)</span>
                    <button
                      type="button"
                      aria-label="Copiar dirección IPv6 EUI-64"
                      onClick={() => handleCopy(eui64Details.fullIpv6, "Dirección IPv6")}
                      className="text-slate-400 hover:text-signal transition-colors"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="text-base font-bold text-emerald-300 break-all">
                    {eui64Details.fullIpv6}
                  </div>
                </Panel>

                <Panel variant="well" className="p-3.5 space-y-1 font-mono text-xs">
                  <div className="text-slate-400 font-sans">Interface ID (64 bits)</div>
                  <div className="text-sm font-semibold text-signal break-all">
                    {eui64Details.interfaceId}
                  </div>
                  <div className="text-[11px] text-slate-400 pt-1 break-all">
                    Link-Local: <span className="text-slate-200">{eui64Details.linkLocal}</span>
                  </div>
                </Panel>
              </div>
            ) : (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-200"
              >
                <AlertTriangle className="h-4 w-4 text-rose-300 shrink-0" />
                <span>{isMacError || isPrefixError}</span>
              </div>
            )}
          </Panel>

          {/* Analizador / Compresor IPv6 */}
          <Panel className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-bold text-white">
                  Compresor, Expansor y Clasificador IPv6 (RFC 5952)
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Normaliza direcciones IPv6 en formato comprimido, expandido completo (8 hextetos) y determina su alcance.
                </p>
              </div>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => setIpv6AnalyzeInput("2001:0db8:0000:0000:0000:ff00:0042:8329")}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
            </div>

            <TextInput
              id={`${baseId}-ipv6-analyze`}
              label="Dirección IPv6 a analizar"
              value={ipv6AnalyzeInput}
              onChange={(e) => setIpv6AnalyzeInput(e.target.value)}
              placeholder="2001:0db8:0000:0000:0000:ff00:0042:8329"
              error={ipv6AnalyzeError}
            />

            {!ipv6AnalyzeError && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <Panel variant="well" className="p-3.5 space-y-1 font-mono text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-sans">Comprimida (RFC 5952)</span>
                    <button
                      type="button"
                      aria-label="Copiar IPv6 comprimida"
                      onClick={() => handleCopy(ipv6Info.compressed, "IPv6 comprimida")}
                      className="text-slate-400 hover:text-signal transition-colors"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="text-sm font-bold text-signal break-all">
                    {ipv6Info.compressed}
                  </div>
                </Panel>

                <Panel variant="well" className="p-3.5 space-y-1 font-mono text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-sans">Expandida (128 bits)</span>
                    <button
                      type="button"
                      aria-label="Copiar IPv6 expandida"
                      onClick={() => handleCopy(ipv6Info.expanded, "IPv6 expandida")}
                      className="text-slate-400 hover:text-signal transition-colors"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="text-xs font-semibold text-slate-200 break-all">
                    {ipv6Info.expanded}
                  </div>
                </Panel>

                <Panel variant="well" className="p-3.5 space-y-1.5">
                  <div className="text-[11px] text-slate-400">Alcance y Tipo</div>
                  <Badge
                    tone={
                      ipv6Info.isLinkLocal
                        ? "warning"
                        : ipv6Info.isMulticast
                          ? "info"
                          : ipv6Info.isGlobalUnicast
                            ? "success"
                            : "neutral"
                    }
                  >
                    {ipv6Info.type}
                  </Badge>
                </Panel>
              </div>
            )}
          </Panel>
        </div>
      )}

      {/* 7. IP A BINARIO */}
      {activeTab === "binary" && (
        <Panel className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-sm font-bold text-white flex items-center gap-2">
                <Binary className="h-4 w-4 text-signal" />
                Visualizador Interactivo IPv4 a Binario
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Haz clic en cualquier bit (0 o 1) para alternarlo y ver su peso decimal al instante.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {octets && (
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => handleCopy(toBinaryString(binaryIp), "IP en binario")}
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copiar binario
                </Button>
              )}
              <Button variant="ghost" size="xs" onClick={() => setBinaryIp("192.168.1.1")}>
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
            </div>
          </div>

          <div className="max-w-md">
            <TextInput
              id={`${baseId}-binary-ip`}
              label="Dirección IPv4"
              value={binaryIp}
              onChange={(e) => setBinaryIp(e.target.value)}
              placeholder="192.168.1.1"
              error={!isBinaryIpValid ? "Introduce 4 octetos válidos entre 0 y 255" : undefined}
            />
          </div>

          {octets ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              {octets.map((oct, i) => {
                const bin = oct.toString(2).padStart(8, "0");
                return (
                  <Panel variant="well" key={i} className="p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Octeto {i + 1}</span>
                      <span className="font-bold font-mono tabular-nums text-signal text-sm">
                        {oct}
                      </span>
                    </div>
                    <div className="grid grid-cols-8 gap-1 text-center font-mono text-[10px] tabular-nums text-slate-400 border-b border-slate-800 pb-1.5">
                      <span>128</span>
                      <span>64</span>
                      <span>32</span>
                      <span>16</span>
                      <span>8</span>
                      <span>4</span>
                      <span>2</span>
                      <span>1</span>
                    </div>
                    <div className="grid grid-cols-8 gap-1 text-center font-mono text-xs tabular-nums font-bold">
                      {bin.split("").map((bit, bIdx) => (
                        <button
                          key={bIdx}
                          type="button"
                          aria-label={`Alternar bit ${bIdx + 1} del octeto ${i + 1}`}
                          onClick={() => handleToggleBinaryBit(i, bIdx)}
                          className={`rounded py-1 transition-colors ${
                            bit === "1"
                              ? "bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                              : "bg-slate-900/70 text-slate-400 hover:text-white"
                          }`}
                        >
                          {bit}
                        </button>
                      ))}
                    </div>
                  </Panel>
                );
              })}
            </div>
          ) : (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-200"
            >
              <AlertTriangle className="h-4 w-4 text-rose-300 shrink-0" />
              <span>Dirección IPv4 inválida. Usa 4 octetos numéricos entre 0 y 255.</span>
            </div>
          )}
        </Panel>
      )}

      {/* 8. TABLA DE SUBNETEO */}
      {activeTab === "table" && (
        <Panel className="p-5 space-y-4">
          <div>
            <h2 className="font-display text-sm font-bold text-white flex items-center gap-2">
              <TableIcon className="h-4 w-4 text-signal" />
              Tabla Maestra de Subneteo IPv4 (/8 a /32)
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Referencia rápida de máscaras decimales, wildcards, hosts totales y utilizables. Haz clic en copiar en cualquier fila.
            </p>
          </div>

          <div className="overflow-x-auto rounded-xl border border-ink-800">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="border-b border-ink-800 bg-[#04070e] font-mono text-[11px] text-slate-400">
                <tr>
                  <th className="py-2.5 px-3">CIDR</th>
                  <th className="py-2.5 px-3">Máscara Decimal</th>
                  <th className="py-2.5 px-3">Wildcard Mask</th>
                  <th className="py-2.5 px-3">Total IPs</th>
                  <th className="py-2.5 px-3">Hosts Útiles</th>
                  <th className="py-2.5 px-3">Clase Histórica</th>
                  <th className="py-2.5 px-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-800/60 font-mono text-xs tabular-nums">
                {SUBNET_TABLE.map((row: SubnetTableRow) => (
                  <tr key={row.cidr} className="hover:bg-ink-800/40">
                    <td className="py-2 px-3 font-bold text-signal">/{row.cidr}</td>
                    <td className="py-2 px-3 text-white">{row.mask}</td>
                    <td className="py-2 px-3 text-slate-300">{row.wildcard}</td>
                    <td className="py-2 px-3 text-amber-300">
                      {row.totalHosts.toLocaleString()}
                    </td>
                    <td className="py-2 px-3 text-emerald-300 font-semibold">
                      {row.usableHosts.toLocaleString()}
                    </td>
                    <td className="py-2 px-3 text-slate-400 font-sans">{row.class}</td>
                    <td className="py-2 px-3 text-right">
                      <button
                        type="button"
                        aria-label={`Copiar máscara de /${row.cidr}`}
                        onClick={() =>
                          handleCopy(`/${row.cidr} | ${row.mask} | Wildcard ${row.wildcard}`, `/${row.cidr}`)
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-[#05080f] px-2 py-1 text-[10px] text-slate-300 hover:border-signal/50 hover:text-signal transition-colors"
                      >
                        <Copy className="h-3 w-3" />
                        Copiar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </div>
  );
}

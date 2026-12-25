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
} from "lucide-react";
import {
  calculateSubnet,
  calculateVLSM,
  getWildcard,
  summarizeRoutes,
  macToEUI64,
  cidrToMask,
  cidrToWildcard,
  SUBNET_TABLE,
  SubnetTableRow,
  VLSMSubnetAllocated,
} from "@/lib/subnet-utils";

export function NetworkCalculators() {
  const baseId = useId();
  const [activeTab, setActiveTab] = useState<
    | "subnet"
    | "vlsm"
    | "cidr"
    | "wildcard"
    | "summarization"
    | "ipv6"
    | "binary"
    | "table"
  >("subnet");

  // 1. Subnet state
  const [subnetIp, setSubnetIp] = useState("192.168.10.15");
  const [subnetCidr, setSubnetCidr] = useState(24);
  const subnetResult = calculateSubnet(subnetIp, subnetCidr);

  // 2. VLSM state
  const [vlsmBase, setVlsmBase] = useState("172.16.0.0/16");
  const [vlsmReqs, setVlsmReqs] = useState<{ id: string; name: string; hostsNeeded: number }[]>([
    { id: "1", name: "LAN_Ingenieria", hostsNeeded: 120 },
    { id: "2", name: "LAN_Ventas", hostsNeeded: 60 },
    { id: "3", name: "LAN_Servidores", hostsNeeded: 25 },
    { id: "4", name: "WAN_Enlace_1", hostsNeeded: 2 },
    { id: "5", name: "WAN_Enlace_2", hostsNeeded: 2 },
  ]);

  const [baseNet, baseCidrStr] = vlsmBase.split("/");
  const baseCidr = parseInt(baseCidrStr, 10) || 24;
  const vlsmResult = calculateVLSM(baseNet, baseCidr, vlsmReqs);

  // 3. Wildcard state
  const [wildcardMask, setWildcardMask] = useState("255.255.255.192");
  const wildcardResult = getWildcard(wildcardMask);

  // 4. Summarization state
  const [summaryInput, setSummaryInput] = useState(
    "192.168.0.0/24\n192.168.1.0/24\n192.168.2.0/24\n192.168.3.0/24"
  );
  const summaryList = summaryInput.split("\n").map((s) => s.trim()).filter(Boolean);
  const summaryResult = summarizeRoutes(summaryList);

  // 5. IPv6 / EUI-64 state
  const [macInput, setMacInput] = useState("00:1A:2B:3C:4D:5E");
  const [ipv6Prefix, setIpv6Prefix] = useState("2001:db8:acad:1::");
  const eui64Result = macToEUI64(macInput, ipv6Prefix);

  // 6. Binary state
  const [binaryIp, setBinaryIp] = useState("192.168.1.1");
  const octets = binaryIp.split(".").map((o) => parseInt(o, 10) || 0);

  const tabs = [
    { id: "subnet", label: "1. Subredes IPv4", icon: Calculator },
    { id: "vlsm", label: "2. Planificador VLSM", icon: Layers },
    { id: "cidr", label: "3. Calculadora CIDR", icon: Sliders },
    { id: "wildcard", label: "4. Wildcard (OSPF/ACL)", icon: Compass },
    { id: "summarization", label: "5. Sumarización", icon: Shuffle },
    { id: "ipv6", label: "6. IPv6 y EUI-64", icon: Binary },
    { id: "binary", label: "7. IP a Binario", icon: Binary },
    { id: "table", label: "8. Tabla de Subneteo", icon: TableIcon },
  ] as const;

  return (
    <div className="space-y-6">
      {/* Tab bar */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-ink-800 bg-ink-950 p-1.5 shadow-md">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                isActive
                  ? "border border-signal/40 bg-signal/15 text-signal shadow-glow"
                  : "text-slate-400 hover:bg-ink-900 hover:text-white"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 1. CALCULADORA DE SUBREDES IPV4 */}
      {activeTab === "subnet" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 rounded-xl border border-ink-800 bg-ink-900 p-5 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Calculator className="h-4 w-4 text-signal" />
              Parámetros de Entrada
            </h3>

            <div>
              <label htmlFor={`${baseId}-subnet-ip`} className="text-xs text-slate-300 font-medium">
                Dirección IP
              </label>
              <input
                id={`${baseId}-subnet-ip`}
                type="text"
                value={subnetIp}
                onChange={(e) => setSubnetIp(e.target.value)}
                className="mt-1 w-full rounded-md border border-ink-700 bg-ink-950 px-3 py-2 text-sm font-mono text-white focus:border-signal focus:outline-none"
                placeholder="192.168.1.1"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs text-slate-300 font-medium">
                <label htmlFor={`${baseId}-subnet-cidr`}>Prefijo CIDR:</label>
                <span className="font-mono text-signal font-bold">/{subnetCidr}</span>
              </div>
              <input
                id={`${baseId}-subnet-cidr`}
                type="range"
                min="8"
                max="30"
                value={subnetCidr}
                onChange={(e) => setSubnetCidr(parseInt(e.target.value, 10))}
                className="mt-2 w-full accent-[#38f0c8]"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
                <span>/8</span>
                <span>/16</span>
                <span>/24</span>
                <span>/30</span>
              </div>
            </div>

            <div className="pt-2 text-xs text-slate-400">
              Máscara decimal:{" "}
              <strong className="text-slate-200 font-mono">{cidrToMask(subnetCidr)}</strong>
            </div>
          </div>

          <div className="lg:col-span-2 rounded-xl border border-ink-800 bg-ink-900 p-5 space-y-4">
            <h3 className="text-sm font-bold text-white">Resultados de Cálculo de Subred</h3>

            {subnetResult ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-lg border border-ink-800 bg-ink-950 p-3 space-y-1">
                  <div className="text-[11px] text-slate-400">Dirección de Red:</div>
                  <div className="text-base font-bold font-mono text-signal">
                    {subnetResult.network} /{subnetResult.cidr}
                  </div>
                </div>

                <div className="rounded-lg border border-ink-800 bg-ink-950 p-3 space-y-1">
                  <div className="text-[11px] text-slate-400">Dirección de Broadcast:</div>
                  <div className="text-base font-bold font-mono text-amber-400">
                    {subnetResult.broadcast}
                  </div>
                </div>

                <div className="rounded-lg border border-ink-800 bg-ink-950 p-3 space-y-1">
                  <div className="text-[11px] text-slate-400">Primer Host Utilizable:</div>
                  <div className="text-sm font-semibold font-mono text-slate-200">
                    {subnetResult.firstHost}
                  </div>
                </div>

                <div className="rounded-lg border border-ink-800 bg-ink-950 p-3 space-y-1">
                  <div className="text-[11px] text-slate-400">Último Host Utilizable:</div>
                  <div className="text-sm font-semibold font-mono text-slate-200">
                    {subnetResult.lastHost}
                  </div>
                </div>

                <div className="rounded-lg border border-ink-800 bg-ink-950 p-3 space-y-1">
                  <div className="text-[11px] text-slate-400">Máscara Wildcard (OSPF/ACL):</div>
                  <div className="text-sm font-mono text-slate-300">{subnetResult.wildcard}</div>
                </div>

                <div className="rounded-lg border border-ink-800 bg-ink-950 p-3 space-y-1">
                  <div className="text-[11px] text-slate-400">Hosts Utilizables (2^h - 2):</div>
                  <div className="text-sm font-bold font-mono text-emerald-400">
                    {subnetResult.usableHosts.toLocaleString()} hosts
                  </div>
                </div>

                <div className="sm:col-span-2 rounded-lg border border-ink-800 bg-ink-950 p-3 space-y-1 font-mono text-xs">
                  <div className="text-[11px] text-slate-400">Desglose Binario:</div>
                  <div className="text-slate-400">IP:   <span className="text-white">{subnetResult.binaryIp}</span></div>
                  <div className="text-slate-400">Mask: <span className="text-signal">{subnetResult.binaryMask}</span></div>
                  <div className="text-slate-400">Net:  <span className="text-emerald-400">{subnetResult.binaryNetwork}</span></div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-rose-400">Dirección IP o máscara no válida.</p>
            )}
          </div>
        </div>
      )}

      {/* 2. PLANIFICADOR VLSM */}
      {activeTab === "vlsm" && (
        <div className="rounded-xl border border-ink-800 bg-ink-900 p-5 space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Layers className="h-4 w-4 text-signal" />
                Planificador de Subredes con Máscara de Longitud Variable (VLSM)
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Calcula la asignación óptima ordenada de mayor a menor número de hosts requeridos.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor={`${baseId}-vlsm-base`} className="text-xs text-slate-300 font-medium">
                Bloque Base Mayor:
              </label>
              <input
                id={`${baseId}-vlsm-base`}
                type="text"
                value={vlsmBase}
                onChange={(e) => setVlsmBase(e.target.value)}
                className="w-36 rounded-md border border-ink-700 bg-ink-950 px-2.5 py-1.5 text-xs font-mono text-white focus:border-signal focus:outline-none"
              />
            </div>
          </div>

          {/* Lista de requerimientos */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-300">Subredes Requeridas:</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {vlsmReqs.map((req, idx) => (
                <div
                  key={req.id}
                  className="flex items-center justify-between rounded-lg border border-ink-800 bg-ink-950 p-2.5"
                >
                  <div className="space-y-0.5">
                    <input
                      type="text"
                      aria-label={`Nombre de subred ${idx + 1}`}
                      value={req.name}
                      onChange={(e) => {
                        const copy = [...vlsmReqs];
                        copy[idx].name = e.target.value;
                        setVlsmReqs(copy);
                      }}
                      className="bg-transparent text-xs font-medium text-white focus:outline-none"
                    />
                    <div className="flex items-center gap-1 text-[11px] text-slate-400">
                      <label htmlFor={`${baseId}-vlsm-hosts-${req.id}`}>Hosts:</label>
                      <input
                        id={`${baseId}-vlsm-hosts-${req.id}`}
                        type="number"
                        min="2"
                        value={req.hostsNeeded}
                        onChange={(e) => {
                          const copy = [...vlsmReqs];
                          copy[idx].hostsNeeded = parseInt(e.target.value, 10) || 2;
                          setVlsmReqs(copy);
                        }}
                        className="w-16 rounded border border-ink-700 bg-ink-900 px-1 py-0.5 font-mono text-signal"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Eliminar subred ${req.name}`}
                    onClick={() => setVlsmReqs(vlsmReqs.filter((_, i) => i !== idx))}
                    className="text-slate-400 hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}

              <button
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
                className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-ink-700 p-3 text-xs font-semibold text-slate-400 hover:border-signal hover:text-signal transition"
              >
                <Plus className="h-4 w-4" />
                Agregar Subred
              </button>
            </div>
          </div>

          {/* Tabla de asignación VLSM */}
          {vlsmResult && vlsmResult.allocated.length > 0 ? (
            <div className="overflow-x-auto rounded-lg border border-ink-800">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="border-b border-ink-800 bg-ink-950 font-mono text-[11px] text-slate-400">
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
                <tbody className="divide-y divide-ink-800/60 font-mono text-xs">
                  {vlsmResult.allocated.map((sub: VLSMSubnetAllocated, i: number) => (
                    <tr key={i} className="hover:bg-ink-800/40">
                      <td className="py-2.5 px-3 font-sans font-bold text-white">{sub.name}</td>
                      <td className="py-2.5 px-3 text-slate-400">{sub.hostsNeeded}</td>
                      <td className="py-2.5 px-3 text-emerald-400 font-semibold">{sub.allocatedHosts}</td>
                      <td className="py-2.5 px-3 text-signal font-bold">{sub.network}</td>
                      <td className="py-2.5 px-3 text-slate-300">
                        {sub.firstHost} - {sub.lastHost}
                      </td>
                      <td className="py-2.5 px-3 text-amber-400">{sub.broadcast}</td>
                      <td className="py-2.5 px-3 text-slate-400">
                        {sub.mask} (/{sub.cidr})
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-rose-400">El bloque base no tiene suficiente espacio.</p>
          )}
        </div>
      )}

      {/* 3. CALCULADORA CIDR */}
      {activeTab === "cidr" && (
        <div className="rounded-xl border border-ink-800 bg-ink-900 p-5 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Sliders className="h-4 w-4 text-signal" />
            Conversor y Equivalencias CIDR
          </h3>
          <p className="text-xs text-slate-400">
            Deslice el prefijo CIDR para obtener al instante su máscara, wildcard y capacidad de hosts.
          </p>

          <div className="max-w-md space-y-3">
            <div className="flex items-center justify-between text-xs font-mono">
              <label htmlFor={`${baseId}-cidr-range`} className="text-slate-300">
                Prefijo Seleccionado:
              </label>
              <span className="text-signal text-lg font-bold">/{subnetCidr}</span>
            </div>
            <input
              id={`${baseId}-cidr-range`}
              type="range"
              min="0"
              max="32"
              value={subnetCidr}
              onChange={(e) => setSubnetCidr(parseInt(e.target.value, 10))}
              className="w-full accent-[#38f0c8]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-2">
            <div className="rounded-lg border border-ink-800 bg-ink-950 p-3">
              <div className="text-[11px] text-slate-400">Máscara Decimal:</div>
              <div className="text-sm font-mono font-bold text-white mt-1">{cidrToMask(subnetCidr)}</div>
            </div>
            <div className="rounded-lg border border-ink-800 bg-ink-950 p-3">
              <div className="text-[11px] text-slate-400">Wildcard Mask:</div>
              <div className="text-sm font-mono font-bold text-signal mt-1">{cidrToWildcard(subnetCidr)}</div>
            </div>
            <div className="rounded-lg border border-ink-800 bg-ink-950 p-3">
              <div className="text-[11px] text-slate-400">Total de IPs (2^(32 - CIDR)):</div>
              <div className="text-sm font-mono font-bold text-amber-400 mt-1">
                {Math.pow(2, 32 - subnetCidr).toLocaleString()}
              </div>
            </div>
            <div className="rounded-lg border border-ink-800 bg-ink-950 p-3">
              <div className="text-[11px] text-slate-400">Hosts Utilizables:</div>
              <div className="text-sm font-mono font-bold text-emerald-400 mt-1">
                {subnetCidr >= 31 ? 0 : (Math.pow(2, 32 - subnetCidr) - 2).toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. WILDCARD MASK CALCULATOR */}
      {activeTab === "wildcard" && (
        <div className="rounded-xl border border-ink-800 bg-ink-900 p-5 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Compass className="h-4 w-4 text-signal" />
            Cálculo de Máscaras Wildcard (Invertidas) para OSPF y ACLs
          </h3>
          <p className="text-xs text-slate-400">
            La máscara wildcard se obtiene restando la máscara de subred de 255.255.255.255.
          </p>

          <div className="max-w-md">
            <label htmlFor={`${baseId}-wildcard-mask`} className="text-xs text-slate-300 font-medium">
              Máscara de Subred:
            </label>
            <input
              id={`${baseId}-wildcard-mask`}
              type="text"
              value={wildcardMask}
              onChange={(e) => setWildcardMask(e.target.value)}
              className="mt-1 w-full rounded-md border border-ink-700 bg-ink-950 px-3 py-2 text-sm font-mono text-white focus:border-signal focus:outline-none"
            />
          </div>

          <div className="rounded-lg border border-ink-800 bg-ink-950 p-4 font-mono text-xs space-y-2">
            <div className="text-slate-400">  255.255.255.255 (Base de cálculo)</div>
            <div className="text-slate-400">- {wildcardMask} (Máscara de subred)</div>
            <div className="border-t border-ink-700 pt-1 text-signal font-bold text-sm">
              = {wildcardResult} (Wildcard resultante para OSPF o ACL)
            </div>
          </div>
        </div>
      )}

      {/* 5. SUMARIZACIÓN DE RUTAS */}
      {activeTab === "summarization" && (
        <div className="rounded-xl border border-ink-800 bg-ink-900 p-5 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Shuffle className="h-4 w-4 text-signal" />
            Sumarización de Rutas (Supernetting)
          </h3>
          <p className="text-xs text-slate-400">
            Introduce una lista de prefijos (uno por línea) para calcular la ruta sumarizada mínima.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor={`${baseId}-summary-list`} className="text-xs text-slate-300 font-medium">
                Subredes a sumarizar:
              </label>
              <textarea
                id={`${baseId}-summary-list`}
                rows={6}
                value={summaryInput}
                onChange={(e) => setSummaryInput(e.target.value)}
                className="mt-1 w-full rounded-md border border-ink-700 bg-ink-950 p-3 text-xs font-mono text-white focus:border-signal focus:outline-none"
              />
            </div>

            <div className="rounded-lg border border-ink-800 bg-ink-950 p-4 space-y-3">
              <div className="text-xs font-semibold text-slate-300">Ruta Sumarizada Calculada:</div>
              {summaryResult ? (
                <div className="space-y-2">
                  <div className="text-lg font-bold font-mono text-signal">
                    {summaryResult.summaryRoute}
                  </div>
                  <div className="text-xs font-mono text-slate-400">
                    Máscara de Red: <strong className="text-white">{summaryResult.summaryMask}</strong>
                  </div>
                  <div className="text-xs font-mono text-slate-400">
                    Prefijo Común: /{summaryResult.summaryCidr}
                  </div>
                  <div className="text-[11px] text-emerald-400">
                    ✓ Permite reemplazar {summaryList.length} entradas en la tabla de enrutamiento por una sola ruta.
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500">Introduce al menos 2 subredes válidas.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 6. IPV6 & EUI-64 */}
      {activeTab === "ipv6" && (
        <div className="rounded-xl border border-ink-800 bg-ink-900 p-5 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Binary className="h-4 w-4 text-signal" />
            Generador de Direcciones IPv6 mediante EUI-64
          </h3>
          <p className="text-xs text-slate-400">
            Convierte una dirección MAC de 48 bits en una dirección IPv6 (insertando FFFE e invirtiendo el bit U/L).
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor={`${baseId}-mac-input`} className="text-xs text-slate-300 font-medium">
                Dirección MAC de 48 bits:
              </label>
              <input
                id={`${baseId}-mac-input`}
                type="text"
                value={macInput}
                onChange={(e) => setMacInput(e.target.value)}
                className="mt-1 w-full rounded-md border border-ink-700 bg-ink-950 px-3 py-2 text-sm font-mono text-white focus:border-signal focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor={`${baseId}-ipv6-prefix`} className="text-xs text-slate-300 font-medium">
                Prefijo IPv6 /64:
              </label>
              <input
                id={`${baseId}-ipv6-prefix`}
                type="text"
                value={ipv6Prefix}
                onChange={(e) => setIpv6Prefix(e.target.value)}
                className="mt-1 w-full rounded-md border border-ink-700 bg-ink-950 px-3 py-2 text-sm font-mono text-white focus:border-signal focus:outline-none"
              />
            </div>
          </div>

          {eui64Result && (
            <div className="rounded-lg border border-ink-800 bg-ink-950 p-4 space-y-2 font-mono text-xs">
              <div className="text-slate-400">
                Dirección IPv6 generada con EUI-64:
              </div>
              <div className="text-base font-bold text-emerald-400">
                {eui64Result}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 7. IP A BINARIO */}
      {activeTab === "binary" && (
        <div className="rounded-xl border border-ink-800 bg-ink-900 p-5 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Binary className="h-4 w-4 text-signal" />
            Visualizador de IP a Binario con Pesos de Bit
          </h3>

          <div className="max-w-md">
            <label htmlFor={`${baseId}-binary-ip`} className="text-xs text-slate-300 font-medium">
              Dirección IPv4:
            </label>
            <input
              id={`${baseId}-binary-ip`}
              type="text"
              value={binaryIp}
              onChange={(e) => setBinaryIp(e.target.value)}
              className="mt-1 w-full rounded-md border border-ink-700 bg-ink-950 px-3 py-2 text-sm font-mono text-white focus:border-signal focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2">
            {octets.slice(0, 4).map((oct, i) => {
              const bin = oct.toString(2).padStart(8, "0");
              return (
                <div key={i} className="rounded-lg border border-ink-800 bg-ink-950 p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Octeto {i + 1}:</span>
                    <span className="font-bold font-mono text-signal text-sm">{oct}</span>
                  </div>
                  <div className="flex justify-between font-mono text-[10px] text-slate-500 border-b border-ink-800 pb-1">
                    <span>128</span>
                    <span>64</span>
                    <span>32</span>
                    <span>16</span>
                    <span>8</span>
                    <span>4</span>
                    <span>2</span>
                    <span>1</span>
                  </div>
                  <div className="flex justify-between font-mono text-xs font-bold text-white">
                    {bin.split("").map((bit, bIdx) => (
                      <span
                        key={bIdx}
                        className={bit === "1" ? "text-emerald-400" : "text-slate-600"}
                      >
                        {bit}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 8. TABLA DE SUBNETEO */}
      {activeTab === "table" && (
        <div className="rounded-xl border border-ink-800 bg-ink-900 p-5 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <TableIcon className="h-4 w-4 text-signal" />
            Tabla Maestra de Subneteo IPv4 (/8 a /32)
          </h3>
          <p className="text-xs text-slate-400">
            Referencia rápida de máscaras decimales, wildcards, hosts totales y utilizables.
          </p>

          <div className="overflow-x-auto rounded-lg border border-ink-800">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="border-b border-ink-800 bg-ink-950 font-mono text-[11px] text-slate-400">
                <tr>
                  <th className="py-2 px-3">CIDR</th>
                  <th className="py-2 px-3">Máscara Decimal</th>
                  <th className="py-2 px-3">Wildcard Mask</th>
                  <th className="py-2 px-3">Total IPs</th>
                  <th className="py-2 px-3">Hosts Útiles</th>
                  <th className="py-2 px-3">Clase Histórica</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-800/60 font-mono text-xs">
                {SUBNET_TABLE.map((row: SubnetTableRow) => (
                  <tr key={row.cidr} className="hover:bg-ink-800/40">
                    <td className="py-2 px-3 font-bold text-signal">/{row.cidr}</td>
                    <td className="py-2 px-3 text-white">{row.mask}</td>
                    <td className="py-2 px-3 text-slate-400">{row.wildcard}</td>
                    <td className="py-2 px-3 text-amber-400">{row.totalHosts.toLocaleString()}</td>
                    <td className="py-2 px-3 text-emerald-400 font-semibold">
                      {row.usableHosts.toLocaleString()}
                    </td>
                    <td className="py-2 px-3 text-slate-500 font-sans">{row.class}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

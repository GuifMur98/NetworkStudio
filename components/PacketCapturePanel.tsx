"use client";

import React, { useEffect, useState } from "react";
import { Activity, ChevronDown, ChevronRight, Download, Filter, RefreshCw, Square, X } from "lucide-react";
import type { DecodedPacket } from "@/lib/pcap-parser";
import { Badge, Button, EmptyState, Panel } from "@/components/ui";

export interface CaptureTarget {
  projectId: string;
  linkId: string;
  label: string;
  capturing: boolean;
}

interface Props {
  target: CaptureTarget | null;
  variant?: "inline" | "drawer";
  onStopCapture: (linkId: string) => void;
  onClose: () => void;
}

export function PacketCapturePanel({
  target,
  variant = "inline",
  onStopCapture,
  onClose,
}: Props) {
  const [packets, setPackets] = useState<DecodedPacket[]>([]);
  const [sizeBytes, setSizeBytes] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [protoFilter, setProtoFilter] = useState("");
  const [expandedPacketIdx, setExpandedPacketIdx] = useState<number | null>(null);

  const fetchPackets = async () => {
    if (!target) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/gns3/capture?projectId=${encodeURIComponent(target.projectId)}&linkId=${encodeURIComponent(
          target.linkId
        )}&mode=inspect`
      );
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "Error al leer captura");
      setPackets(data.packets || []);
      setSizeBytes(data.sizeBytes || 0);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!target) return;
    setExpandedPacketIdx(null);
    fetchPackets();
    const t = setInterval(fetchPackets, 3500);
    return () => clearInterval(t);
  }, [target?.linkId, target?.projectId]);

  if (!target) return null;

  const filtered = packets.filter((p) => {
    const q = protoFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      p.protocol.toLowerCase().includes(q) ||
      p.src.toLowerCase().includes(q) ||
      p.dst.toLowerCase().includes(q) ||
      p.info.toLowerCase().includes(q)
    );
  });

  const protoTone = (proto: string) => {
    if (proto === "OSPF" || proto === "EIGRP" || proto.includes("BGP")) return "success" as const;
    if (proto === "ICMP") return "signal" as const;
    if (proto === "ARP" || proto === "STP" || proto === "CDP/VTP") return "warning" as const;
    if (proto === "DHCP" || proto === "DNS") return "info" as const;
    return "neutral" as const;
  };

  const panelContent = (
    <Panel className="overflow-hidden border-rose-500/35 shadow-2xl flex flex-col max-h-[42dvh]">
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-[#0a101d] px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`h-2.5 w-2.5 rounded-full shrink-0 ${
              target.capturing ? "bg-rose-500 animate-pulse" : "bg-slate-500"
            }`}
          />
          <Activity className="h-4 w-4 text-rose-400 shrink-0" />
          <div className="min-w-0">
            <div className="font-mono text-xs font-bold text-white truncate">
              Inspector de Paquetes Wireshark · {target.label}
            </div>
            <div className="font-mono text-[10px] text-slate-400 tabular-nums">
              {packets.length} tramas decodificadas · {(sizeBytes / 1024).toFixed(1)} KB en PCAP
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Filter className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              aria-label="Filtrar paquetes por protocolo, origen o destino"
              value={protoFilter}
              onChange={(e) => setProtoFilter(e.target.value)}
              placeholder="Filtro: icmp, ospf, arp..."
              className="noc-input noc-input-sm pl-7 pr-2.5 font-mono w-44"
            />
          </div>

          <Button type="button" variant="outline" size="xs" onClick={fetchPackets} disabled={loading}>
            <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
            Refrescar
          </Button>

          <a
            href={`/api/gns3/capture?projectId=${encodeURIComponent(
              target.projectId
            )}&linkId=${encodeURIComponent(target.linkId)}&mode=download`}
            className="inline-flex items-center gap-1 rounded-lg border border-signal/40 bg-signal/15 px-3 py-1 font-mono text-[11px] font-bold text-signal hover:bg-signal/25 transition whitespace-nowrap"
          >
            <Download className="h-3 w-3" />
            Descargar .pcap
          </a>

          {target.capturing && (
            <Button
              type="button"
              variant="danger"
              size="xs"
              onClick={() => onStopCapture(target.linkId)}
            >
              <Square className="h-3 w-3" />
              Detener
            </Button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white transition"
            aria-label="Cerrar panel de captura"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="shrink-0 bg-amber-950/30 border-b border-amber-500/30 px-4 py-2 font-mono text-xs text-amber-300">
          {error} (asegúrate de haber generado tráfico en el enlace tras iniciar la captura).
        </div>
      )}

      <div className="flex-1 min-h-0 overflow-auto bg-[#03050a]">
        {filtered.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={<Activity className="h-5 w-5 text-rose-400" />}
              title="Sin paquetes capturados aún"
              description="Envía tráfico en el enlace (ping, Hellos OSPF, ARP) y pulsa Refrescar para inspeccionar las tramas."
              className="py-6"
            />
          </div>
        ) : (
          <table className="w-full text-left font-mono text-[11px] tabular-nums">
            <thead className="sticky top-0 bg-[#080d18] text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-2 px-3 w-8" aria-label="Expandir" />
                <th className="py-2 px-3">No.</th>
                <th className="py-2 px-3">Tiempo</th>
                <th className="py-2 px-3">Origen</th>
                <th className="py-2 px-3">Destino</th>
                <th className="py-2 px-3">Protocolo</th>
                <th className="py-2 px-3">Len</th>
                <th className="py-2 px-3">Información</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50 text-slate-300">
              {filtered.map((p) => {
                const isExpanded = expandedPacketIdx === p.index;
                const hasHex = Boolean(p.hexPreview || p.asciiPreview);
                return (
                  <React.Fragment key={p.index}>
                    <tr
                      onClick={() => setExpandedPacketIdx((cur) => (cur === p.index ? null : p.index))}
                      className={`hover:bg-slate-900/60 transition-colors ${
                        hasHex ? "cursor-pointer" : ""
                      } ${isExpanded ? "bg-slate-900/80" : ""}`}
                    >
                      <td className="py-1.5 px-3 text-slate-400">
                        {hasHex && (
                          <button
                            type="button"
                            aria-label={isExpanded ? `Ocultar detalle paquete ${p.index}` : `Ver detalle paquete ${p.index}`}
                            className="inline-flex items-center text-slate-400 hover:text-signal"
                          >
                            {isExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                          </button>
                        )}
                      </td>
                      <td className="py-1.5 px-3 text-slate-400">{p.index}</td>
                      <td className="py-1.5 px-3 text-slate-400">{p.timeOffset}s</td>
                      <td className="py-1.5 px-3 text-slate-200">{p.src}</td>
                      <td className="py-1.5 px-3 text-slate-200">{p.dst}</td>
                      <td className="py-1.5 px-3">
                        <Badge tone={protoTone(p.protocol)}>
                          {p.protocol}
                          {p.vlan ? ` (V${p.vlan})` : ""}
                        </Badge>
                      </td>
                      <td className="py-1.5 px-3 text-slate-400">{p.length}</td>
                      <td className="py-1.5 px-3 text-slate-300">{p.info}</td>
                    </tr>
                    {isExpanded && hasHex && (
                      <tr className="bg-[#05080f]">
                        <td colSpan={8} className="px-4 py-3">
                          <div className="noc-well p-3 space-y-2">
                            <div className="flex items-center justify-between text-[10px] text-slate-400">
                              <span className="font-bold text-signal">
                                Inspección Hex / ASCII · Trama #{p.index} ({p.length} bytes)
                              </span>
                              <span>{p.src} → {p.dst}</span>
                            </div>
                            {p.hexPreview && (
                              <pre className="overflow-x-auto text-[11px] leading-relaxed text-slate-200 whitespace-pre">
                                {p.hexPreview}
                              </pre>
                            )}
                            {p.asciiPreview && (
                              <div className="text-[10px] text-slate-400 break-all">
                                <span className="text-slate-300 font-semibold">ASCII: </span>
                                {p.asciiPreview}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </Panel>
  );

  if (variant === "drawer") {
    return (
      <div
        role="region"
        aria-label="Panel de captura de paquetes"
        className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-[1680px] ns-popover-surface"
      >
        {panelContent}
      </div>
    );
  }

  return panelContent;
}

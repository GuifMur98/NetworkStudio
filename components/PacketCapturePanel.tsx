"use client";

import React, { useEffect, useState } from "react";
import { Activity, Download, RefreshCw, Square, X, Filter } from "lucide-react";
import type { DecodedPacket } from "@/lib/pcap-parser";

export interface CaptureTarget {
  projectId: string;
  linkId: string;
  label: string;
  capturing: boolean;
}

interface Props {
  target: CaptureTarget | null;
  onStopCapture: (linkId: string) => void;
  onClose: () => void;
}

export function PacketCapturePanel({ target, onStopCapture, onClose }: Props) {
  const [packets, setPackets] = useState<DecodedPacket[]>([]);
  const [sizeBytes, setSizeBytes] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [protoFilter, setProtoFilter] = useState("");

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

  const protoBadge = (proto: string) => {
    if (proto === "OSPF" || proto === "EIGRP" || proto.includes("BGP")) {
      return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
    }
    if (proto === "ICMP") return "bg-cyan-500/15 text-cyan-300 border-cyan-500/30";
    if (proto === "ARP" || proto === "STP" || proto === "CDP/VTP") {
      return "bg-amber-500/15 text-amber-300 border-amber-500/30";
    }
    if (proto === "DHCP" || proto === "DNS") {
      return "bg-violet-500/15 text-violet-300 border-violet-500/30";
    }
    return "bg-slate-800 text-slate-300 border-slate-700";
  };

  return (
    <div className="noc-panel rounded-2xl overflow-hidden border border-rose-500/30">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-[#0a101d] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              target.capturing ? "bg-rose-500 animate-pulse" : "bg-slate-500"
            }`}
          />
          <Activity className="h-4 w-4 text-rose-400" />
          <div>
            <div className="font-mono text-xs font-bold text-white">
              Inspector de Paquetes Wireshark · {target.label}
            </div>
            <div className="font-mono text-[10px] text-slate-400">
              {packets.length} tramas decodificadas · {(sizeBytes / 1024).toFixed(1)} KB en PCAP
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Filter className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              aria-label="Filtrar paquetes por protocolo, origen o destino"
              value={protoFilter}
              onChange={(e) => setProtoFilter(e.target.value)}
              placeholder="Filtro: icmp, ospf, arp..."
              className="rounded-lg border border-slate-800 bg-[#05080f] pl-7 pr-2.5 py-1 font-mono text-[11px] text-white placeholder-slate-500 focus:border-signal focus:outline-none w-44"
            />
          </div>

          <button
            onClick={fetchPackets}
            disabled={loading}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-ink-850 px-2.5 py-1.5 font-mono text-[11px] text-slate-200 hover:border-signal hover:text-signal transition"
          >
            <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
            Refrescar
          </button>

          <a
            href={`/api/gns3/capture?projectId=${encodeURIComponent(
              target.projectId
            )}&linkId=${encodeURIComponent(target.linkId)}&mode=download`}
            className="inline-flex items-center gap-1 rounded-lg border border-signal/40 bg-signal/15 px-3 py-1.5 font-mono text-[11px] font-bold text-signal hover:bg-signal/25 transition"
          >
            <Download className="h-3 w-3" />
            Descargar .pcap
          </a>

          {target.capturing && (
            <button
              onClick={() => onStopCapture(target.linkId)}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/15 px-2.5 py-1.5 font-mono text-[11px] font-bold text-rose-300 hover:bg-rose-500/25 transition"
            >
              <Square className="h-3 w-3" />
              Detener
            </button>
          )}

          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:text-white"
            aria-label="Cerrar panel de captura"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-amber-950/30 border-b border-amber-500/30 px-4 py-2 font-mono text-xs text-amber-300">
          {error} (asegúrate de haber generado tráfico en el enlace tras iniciar la captura).
        </div>
      )}

      <div className="max-h-72 overflow-auto bg-[#03050a]">
        <table className="w-full text-left font-mono text-[11px]">
          <thead className="sticky top-0 bg-[#080d18] text-slate-400 border-b border-slate-800">
            <tr>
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
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-6 text-center text-slate-500">
                  Sin paquetes capturados aún en este enlace. Envía tráfico (`ping`, Hellos OSPF, ARP) y pulsa Refrescar.
                </td>
              </tr>
            ) : (
              filtered.map((p) => (
                <tr key={p.index} className="hover:bg-slate-900/60">
                  <td className="py-1.5 px-3 text-slate-500">{p.index}</td>
                  <td className="py-1.5 px-3 text-slate-400">{p.timeOffset}s</td>
                  <td className="py-1.5 px-3 text-slate-200">{p.src}</td>
                  <td className="py-1.5 px-3 text-slate-200">{p.dst}</td>
                  <td className="py-1.5 px-3">
                    <span className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${protoBadge(p.protocol)}`}>
                      {p.protocol}{p.vlan ? ` (V${p.vlan})` : ""}
                    </span>
                  </td>
                  <td className="py-1.5 px-3 text-slate-400">{p.length}</td>
                  <td className="py-1.5 px-3 text-slate-300">{p.info}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

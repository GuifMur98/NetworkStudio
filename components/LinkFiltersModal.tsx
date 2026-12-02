"use client";

import React, { useEffect, useState } from "react";
import { Pause, Play, Save, SlidersHorizontal, X } from "lucide-react";
import type { StudioLink, StudioLinkFilters } from "@/components/Gns3StudioCanvas";

interface Props {
  link: StudioLink | null;
  onClose: () => void;
  onSaveLink: (
    linkId: string,
    payload: { suspend?: boolean; filters?: StudioLinkFilters }
  ) => Promise<void>;
}

export function LinkFiltersModal({ link, onClose, onSaveLink }: Props) {
  const [suspend, setSuspend] = useState(false);
  const [delayMs, setDelayMs] = useState(0);
  const [jitterMs, setJitterMs] = useState(0);
  const [packetLoss, setPacketLoss] = useState(0);
  const [frequencyDrop, setFrequencyDrop] = useState(0);
  const [corrupt, setCorrupt] = useState(0);
  const [bpf, setBpf] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!link) return;
    setError(null);
    setSuspend(!!link.suspend);
    const f = link.filters || {};
    setDelayMs(Array.isArray(f.delay) ? Number(f.delay[0] || 0) : 0);
    setJitterMs(Array.isArray(f.delay) ? Number(f.delay[1] || 0) : 0);
    setPacketLoss(Array.isArray(f.packet_loss) ? Number(f.packet_loss[0] || 0) : 0);
    setFrequencyDrop(Array.isArray(f.frequency_drop) ? Number(f.frequency_drop[0] || 0) : 0);
    setCorrupt(Array.isArray(f.corrupt) ? Number(f.corrupt[0] || 0) : 0);
    setBpf(Array.isArray(f.bpf) ? String(f.bpf[0] || "") : "");
  }, [link]);

  if (!link) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const filters: StudioLinkFilters = {
        delay: delayMs > 0 || jitterMs > 0 ? [Math.max(0, delayMs), Math.max(0, jitterMs)] : [],
        packet_loss: packetLoss > 0 ? [Math.max(0, Math.min(100, packetLoss))] : [],
        frequency_drop: frequencyDrop !== 0 ? [frequencyDrop] : [],
        corrupt: corrupt > 0 ? [Math.max(0, Math.min(100, corrupt))] : [],
        bpf: bpf.trim() ? [bpf.trim()] : [],
      };
      await onSaveLink(link.linkId, { suspend, filters });
      onClose();
    } catch (err: any) {
      setError(err?.message || "No se pudieron guardar los filtros del enlace en GNS3.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <form
        onSubmit={handleSubmit}
        className="noc-panel w-full max-w-lg rounded-2xl border border-purple-500/40 bg-[#060911] shadow-2xl overflow-hidden text-xs"
      >
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#0a101d] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-purple-300" />
            <div>
              <h2 className="font-display text-sm font-bold text-white">
                Filtros y Estado de Enlace (GNS3 Packet Filters)
              </h2>
              <div className="font-mono text-[10px] text-slate-400">
                {link.a}:{link.aPortName || link.aPortLabel} ↔ {link.b}:{link.bPortName || link.bPortLabel}
              </div>
            </div>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white p-1">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#05080f] px-3.5 py-2.5 cursor-pointer">
            <span className="flex items-center gap-2 font-semibold text-slate-200">
              {suspend ? <Pause className="h-4 w-4 text-rose-400" /> : <Play className="h-4 w-4 text-emerald-400" />}
              Suspender Enlace Físicamente (`suspend` — simula corte de cable)
            </span>
            <input
              type="checkbox"
              checked={suspend}
              onChange={(e) => setSuspend(e.target.checked)}
              className="rounded border-slate-700 bg-ink-900 text-rose-500"
            />
          </label>

          <div className="grid grid-cols-2 gap-3 font-mono">
            <div className="space-y-1">
              <label className="text-[11px] text-slate-400">Latencia / Delay (ms)</label>
              <input
                type="number"
                min={0}
                max={10000}
                value={delayMs}
                onChange={(e) => setDelayMs(Number(e.target.value) || 0)}
                className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-slate-400">Jitter (± ms)</label>
              <input
                type="number"
                min={0}
                max={5000}
                value={jitterMs}
                onChange={(e) => setJitterMs(Number(e.target.value) || 0)}
                className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-slate-400">Packet Loss (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={packetLoss}
                onChange={(e) => setPacketLoss(Number(e.target.value) || 0)}
                className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-slate-400">Frequency Drop (1 cada N)</label>
              <input
                type="number"
                value={frequencyDrop}
                onChange={(e) => setFrequencyDrop(Number(e.target.value) || 0)}
                placeholder="0 = desactivado"
                className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-slate-400">Corrupt Packets (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={corrupt}
                onChange={(e) => setCorrupt(Number(e.target.value) || 0)}
                className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-slate-400">Filtro BPF (libpcap)</label>
              <input
                value={bpf}
                onChange={(e) => setBpf(e.target.value)}
                placeholder="Ej: icmp or tcp port 80"
                className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 text-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                setDelayMs(0);
                setJitterMs(0);
                setPacketLoss(0);
                setFrequencyDrop(0);
                setCorrupt(0);
                setBpf("");
                setSuspend(false);
              }}
              className="rounded-lg border border-slate-700 bg-[#05080f] px-2.5 py-1 font-mono text-[10px] text-slate-300 hover:text-white"
            >
              Limpiar Filtros
            </button>
            <button
              type="button"
              onClick={() => {
                setDelayMs(120);
                setJitterMs(25);
                setPacketLoss(3);
              }}
              className="rounded-lg border border-purple-500/40 bg-purple-500/10 px-2.5 py-1 font-mono text-[10px] text-purple-300"
            >
              Simular WAN Degradada (120ms · 3% loss)
            </button>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 px-3 py-2 text-rose-300">
              {error}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-800 bg-[#0a101d] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-700 px-4 py-2 font-semibold text-slate-300 hover:bg-slate-800"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-signal px-5 py-2 font-bold text-ink-950 hover:bg-signal-dim disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Aplicando..." : "Aplicar en GNS3"}
          </button>
        </div>
      </form>
    </div>
  );
}

"use client";

import React, { useEffect, useId, useState } from "react";
import { Pause, Play, Save, SlidersHorizontal } from "lucide-react";
import type { StudioLink, StudioLinkFilters } from "@/components/Gns3StudioCanvas";
import { Button, Modal, TextInput } from "@/components/ui";

interface Props {
  link: StudioLink | null;
  isOffline?: boolean;
  onClose: () => void;
  onSaveLink: (
    linkId: string,
    payload: { suspend?: boolean; filters?: StudioLinkFilters }
  ) => Promise<void>;
}

export function LinkFiltersModal({ link, isOffline = false, onClose, onSaveLink }: Props) {
  const formId = useId();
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!link) return;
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
    <Modal
      open={!!link}
      onClose={onClose}
      title="Filtros y Estado de Enlace (GNS3 Packet Filters)"
      subtitle={
        link
          ? `${link.a}:${link.aPortName || link.aPortLabel} ↔ ${link.b}:${link.bPortName || link.bPortLabel}`
          : undefined
      }
      icon={<SlidersHorizontal className="h-4 w-4 text-purple-300" />}
      size="md"
      borderTone="purple"
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} loading={saving}>
            <Save className="h-3.5 w-3.5" />
            {saving ? "Aplicando..." : isOffline ? "Aplicar en Borrador" : "Aplicar en GNS3"}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4 text-xs">
        <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#05080f] px-3.5 py-2.5 cursor-pointer">
          <span className="flex items-center gap-2 font-semibold text-slate-200">
            {suspend ? (
              <Pause className="h-4 w-4 text-rose-400 shrink-0" />
            ) : (
              <Play className="h-4 w-4 text-emerald-400 shrink-0" />
            )}
            <span>Suspender Enlace Físicamente (`suspend` — simula corte de cable)</span>
          </span>
          <input
            type="checkbox"
            checked={suspend}
            onChange={(e) => setSuspend(e.target.checked)}
            className="rounded border-slate-700 bg-ink-900 text-rose-500"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <TextInput
            label="Latencia / Delay (ms)"
            type="number"
            min={0}
            max={10000}
            value={delayMs}
            onChange={(e) => setDelayMs(Number(e.target.value) || 0)}
          />
          <TextInput
            label="Jitter (± ms)"
            type="number"
            min={0}
            max={5000}
            value={jitterMs}
            onChange={(e) => setJitterMs(Number(e.target.value) || 0)}
          />
          <TextInput
            label="Packet Loss (%)"
            type="number"
            min={0}
            max={100}
            value={packetLoss}
            onChange={(e) => setPacketLoss(Number(e.target.value) || 0)}
          />
          <TextInput
            label="Frequency Drop (1 cada N)"
            type="number"
            value={frequencyDrop}
            onChange={(e) => setFrequencyDrop(Number(e.target.value) || 0)}
            placeholder="0 = desactivado"
          />
          <TextInput
            label="Corrupt Packets (%)"
            type="number"
            min={0}
            max={100}
            value={corrupt}
            onChange={(e) => setCorrupt(Number(e.target.value) || 0)}
          />
          <TextInput
            label="Filtro BPF (libpcap)"
            value={bpf}
            onChange={(e) => setBpf(e.target.value)}
            placeholder="Ej: icmp or tcp port 80"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => {
              setDelayMs(0);
              setJitterMs(0);
              setPacketLoss(0);
              setFrequencyDrop(0);
              setCorrupt(0);
              setBpf("");
              setSuspend(false);
            }}
          >
            Limpiar Filtros
          </Button>
          <button
            type="button"
            onClick={() => {
              setDelayMs(120);
              setJitterMs(25);
              setPacketLoss(3);
            }}
            className="rounded-lg border border-purple-500/40 bg-purple-500/10 px-2.5 py-1 font-mono text-[10px] text-purple-300 hover:bg-purple-500/20 transition"
          >
            Simular WAN Degradada (120ms · 3% loss)
          </button>
        </div>

        {error && (
          <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-950/30 px-3 py-2 text-rose-300">
            {error}
          </div>
        )}
      </form>
    </Modal>
  );
}

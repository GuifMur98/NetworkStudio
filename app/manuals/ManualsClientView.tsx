"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, Clock, ArrowRight, Search, FileText } from "lucide-react";
import type { Manual } from "@/lib/content";

interface Props {
  manuals: Manual[];
}

export function ManualsClientView({ manuals }: Props) {
  const [selectedCategory, setSelectedCategory] = useState<string>("Todos");
  const [query, setQuery] = useState("");

  const categories = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const m of manuals) {
      counts[m.category] = (counts[m.category] || 0) + 1;
    }
    return [
      { name: "Todos", count: manuals.length },
      ...Object.entries(counts).map(([name, count]) => ({ name, count })),
    ];
  }, [manuals]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return manuals.filter((m) => {
      const catOk = selectedCategory === "Todos" || m.category === selectedCategory;
      const qOk =
        !q ||
        m.title.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [manuals, selectedCategory, query]);

  const categoryColor = (cat: string) => {
    if (cat.includes("Fortinet")) return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
    if (cat.includes("Ciberseguridad")) return "bg-rose-500/15 text-rose-300 border-rose-500/30";
    if (cat.includes("CCNP")) return "bg-violet-500/15 text-violet-300 border-violet-500/30";
    if (cat.includes("Service")) return "bg-blue-500/15 text-blue-300 border-blue-500/30";
    if (cat.includes("Sistemas")) return "bg-amber-500/15 text-amber-300 border-amber-500/30";
    return "bg-signal/15 text-signal border-signal/30";
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="noc-panel animate-reveal rounded-2xl p-6 sm:p-8 space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-signal/30 bg-signal/10 px-3 py-1 font-mono text-[11px] font-semibold text-signal">
          <BookOpen className="h-3.5 w-3.5" />
          BIBLIOTECA DE INGENIERÍA ({manuals.length} MANUALES)
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          Manuales Técnicos de Referencia
        </h1>
        <p className="text-sm text-slate-300 max-w-3xl leading-relaxed">
          Colección completa de referencia técnica con ilustraciones vectoriales: Cisco CCNA y CCNP/SPCOR, Fundamentos IP, GNU/Linux y RHCSA EX200, Redes de Proveedor MPLS/BGP,{" "}
          <strong className="text-white">19 módulos de Fortinet FortiGate, FortiManager y FortiAnalyzer</strong>,
          Cisco FTD/FMC, Cisco ISE/PKI, SecOps/SOC y la Guía completa de Kali Linux.
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="noc-panel rounded-xl p-4 space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar manual (ej: IPsec, SD-WAN, NAT, FSSO, Kali, MPLS, Linux, ASA)..."
            className="w-full rounded-lg border border-slate-800 bg-[#05080f] pl-9 pr-4 py-2 text-xs sm:text-sm text-white placeholder-slate-500 focus:border-signal focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat.name}
              onClick={() => setSelectedCategory(cat.name)}
              className={`rounded-lg px-3 py-1.5 font-mono text-[11px] font-semibold transition ${
                selectedCategory === cat.name
                  ? "bg-signal text-ink-950 font-bold"
                  : "border border-slate-800 bg-[#05080f] text-slate-400 hover:text-white"
              }`}
            >
              {cat.name} ({cat.count})
            </button>
          ))}
        </div>
      </div>

      {/* Manuals Grid */}
      {filtered.length === 0 ? (
        <div className="noc-panel rounded-2xl p-10 text-center space-y-2">
          <FileText className="h-8 w-8 text-slate-500 mx-auto" />
          <div className="text-sm font-semibold text-white">No hay manuales que coincidan con tu búsqueda</div>
          <p className="text-xs text-slate-400">Prueba con otro término o selecciona la categoría Todos.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((m, idx) => (
            <Link
              key={m.slug}
              href={`/manuals/${m.slug}`}
              className="noc-panel group flex flex-col justify-between rounded-2xl p-5 transition hover:border-signal/50 space-y-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span className={`rounded border px-2 py-0.5 font-semibold ${categoryColor(m.category)}`}>
                    {m.category}
                  </span>
                  <span className="flex items-center gap-1 text-slate-400 shrink-0">
                    <Clock className="h-3 w-3" />
                    {m.readTimeMinutes} min
                  </span>
                </div>

                <h2 className="font-display text-base sm:text-lg font-bold text-white group-hover:text-signal transition line-clamp-2">
                  {m.title}
                </h2>
                <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">
                  {m.description}
                </p>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-800/80 text-xs font-semibold text-signal">
                <span className="font-mono text-[11px] text-slate-500">
                  #{String(idx + 1).padStart(2, "0")}
                </span>
                <span className="flex items-center gap-1 group-hover:translate-x-1 transition">
                  Leer manual completo <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

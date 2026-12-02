"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Settings, Home } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <div className="noc-panel rounded-2xl border border-rose-500/30 p-8 space-y-5 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-500/40 bg-rose-500/10 text-rose-400">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <div className="space-y-2">
          <h2 className="font-display text-2xl font-extrabold text-white">
            Se produjo un error inesperado
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 font-mono break-words">
            {error?.message || "No se pudo renderizar esta vista de NetworkStudio."}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            onClick={() => reset()}
            className="inline-flex items-center gap-2 rounded-xl bg-signal px-4 py-2 text-xs font-bold text-ink-950 hover:bg-signal-dim transition"
          >
            <RotateCcw className="h-4 w-4" />
            Reintentar
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#05080f] px-4 py-2 text-xs font-semibold text-slate-200 hover:border-signal/60 transition"
          >
            <Home className="h-4 w-4" />
            Ir al Panel NOC
          </Link>
          <Link
            href="/settings"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#05080f] px-4 py-2 text-xs font-semibold text-slate-200 hover:border-signal/60 transition"
          >
            <Settings className="h-4 w-4" />
            Configuración
          </Link>
        </div>
      </div>
    </div>
  );
}

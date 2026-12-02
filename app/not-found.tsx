import React from "react";
import Link from "next/link";
import { Compass, Home, Layers } from "lucide-react";

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <div className="noc-panel rounded-2xl p-8 text-center space-y-4">
        <div className="font-mono text-xs font-bold uppercase tracking-widest text-signal">
          ERROR 404 · RUTA NO ENCONTRADA
        </div>
        <h1 className="font-display text-3xl font-extrabold text-white">
          Recurso no disponible
        </h1>
        <p className="text-xs sm:text-sm text-slate-300">
          La lección, laboratorio o manual solicitado no existe o fue reubicado en el catálogo.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-signal px-4 py-2 text-xs font-bold text-ink-950 hover:bg-signal-dim transition"
          >
            <Home className="h-4 w-4" />
            Panel Principal
          </Link>
          <Link
            href="/catalog"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#05080f] px-4 py-2 text-xs font-semibold text-slate-200 hover:border-signal/60 transition"
          >
            <Layers className="h-4 w-4" />
            Catálogo Completo
          </Link>
          <Link
            href="/ccna"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#05080f] px-4 py-2 text-xs font-semibold text-slate-200 hover:border-signal/60 transition"
          >
            <Compass className="h-4 w-4" />
            Ruta CCNA
          </Link>
        </div>
      </div>
    </div>
  );
}

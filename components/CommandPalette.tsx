"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Compass, FileText, Search, Terminal, X } from "lucide-react";

interface SearchEntry {
  title: string;
  href: string;
  kind: "lesson" | "lab" | "manual" | "tool";
  badge: string;
}

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const listboxId = useId();
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<SearchEntry[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    setQuery("");
    setActiveIdx(0);
    const timer = setTimeout(() => inputRef.current?.focus(), 20);
    if (items.length === 0) {
      fetch("/api/search")
        .then((r) => r.json())
        .then((d) => {
          if (Array.isArray(d.items)) setItems(d.items);
        })
        .catch(() => {});
    }
    return () => {
      clearTimeout(timer);
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === "function") {
        previousFocusRef.current.focus();
      }
    };
  }, [open, items.length]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 14);
    const terms = q.split(/\s+/);
    return items
      .filter((item) => {
        const hay = `${item.title} ${item.badge} ${item.href}`.toLowerCase();
        return terms.every((t) => hay.includes(t));
      })
      .slice(0, 20);
  }, [items, query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  if (!open) return null;

  const navigate = (href: string) => {
    onClose();
    router.push(href);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => Math.min(Math.max(0, filtered.length - 1), i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && filtered[activeIdx]) {
      e.preventDefault();
      navigate(filtered[activeIdx].href);
    } else if (e.key === "Tab" && dialogRef.current) {
      const focusables = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          "button:not([disabled]), input:not([disabled])"
        )
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  const iconFor = (kind: SearchEntry["kind"]) => {
    if (kind === "lab") return <Terminal className="h-3.5 w-3.5 text-emerald-400 shrink-0" />;
    if (kind === "lesson") return <BookOpen className="h-3.5 w-3.5 text-signal shrink-0" />;
    if (kind === "manual") return <FileText className="h-3.5 w-3.5 text-amber-400 shrink-0" />;
    return <Compass className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  };

  const activeOptionId =
    filtered.length > 0 && filtered[activeIdx] ? `${listboxId}-opt-${activeIdx}` : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 backdrop-blur-sm pt-16 px-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Buscador rápido de NetworkStudio"
        className="ns-modal-surface w-full max-w-2xl rounded-2xl border border-slate-700/90 bg-[#070b14] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 border-b border-slate-800 px-4 py-3">
          <Search className="h-4 w-4 text-signal shrink-0" />
          <input
            ref={inputRef}
            role="combobox"
            aria-label="Buscar lecciones, laboratorios GNS3, manuales o herramientas"
            aria-expanded="true"
            aria-controls={listboxId}
            aria-activedescendant={activeOptionId}
            aria-autocomplete="list"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar lecciones, laboratorios GNS3, manuales o herramientas..."
            className="w-full bg-transparent text-sm text-white placeholder-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white transition"
            aria-label="Cerrar buscador"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div
          id={listboxId}
          role="listbox"
          aria-label="Resultados de búsqueda"
          className="max-h-[400px] overflow-y-auto divide-y divide-slate-800/50 p-2"
        >
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400 font-mono">
              Sin coincidencias para &quot;{query}&quot;
            </div>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={`${item.href}-${idx}`}
                id={`${listboxId}-opt-${idx}`}
                type="button"
                role="option"
                aria-selected={idx === activeIdx}
                onClick={() => navigate(item.href)}
                onMouseEnter={() => setActiveIdx(idx)}
                className={`w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                  idx === activeIdx
                    ? "bg-signal/15 text-white border border-signal/30"
                    : "text-slate-300 hover:bg-slate-800/40 border border-transparent"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {iconFor(item.kind)}
                  <span className="truncate text-xs sm:text-sm font-medium">{item.title}</span>
                </div>
                <span className="shrink-0 rounded bg-slate-800/90 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                  {item.badge}
                </span>
              </button>
            ))
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-800 bg-[#05080f] px-4 py-2 text-[10px] font-mono text-slate-400">
          <span>↑↓ Navegar · Enter Abrir · Esc Cerrar</span>
          <span>{items.length} recursos indexados</span>
        </div>
      </div>
    </div>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import type { ToastDetail, ToastTone } from "@/lib/toast";

interface ActiveToast extends Required<ToastDetail> {}

const TONE_STYLES: Record<ToastTone, { border: string; icon: React.ComponentType<{ className?: string }>; text: string }> = {
  success: { border: "border-emerald-500/45 bg-[#071512]/95", icon: CheckCircle2, text: "text-emerald-300" },
  info: { border: "border-signal/45 bg-[#08131d]/95", icon: Info, text: "text-signal" },
  warning: { border: "border-amber-500/45 bg-[#181207]/95", icon: AlertTriangle, text: "text-amber-300" },
  error: { border: "border-rose-500/45 bg-[#19090d]/95", icon: XCircle, text: "text-rose-300" },
};

export function ToastContainer() {
  const [toasts, setToasts] = useState<ActiveToast[]>([]);

  useEffect(() => {
    const handler = (ev: Event) => {
      const detail = (ev as CustomEvent<ToastDetail>).detail;
      if (!detail?.message) return;
      const item: ActiveToast = {
        id: detail.id || `${Date.now()}`,
        message: detail.message,
        tone: detail.tone || "success",
        durationMs: detail.durationMs || 2600,
      };
      setToasts((prev) => [...prev.slice(-3), item]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== item.id));
      }, item.durationMs);
    };

    window.addEventListener("ns:toast", handler);
    return () => window.removeEventListener("ns:toast", handler);
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div className="no-print fixed bottom-5 right-5 z-[70] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((t) => {
        const cfg = TONE_STYLES[t.tone];
        const Icon = cfg.icon;
        return (
          <div
            key={t.id}
            className={`pointer-events-auto animate-reveal flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 shadow-2xl backdrop-blur-md text-xs font-medium text-slate-100 ${cfg.border}`}
          >
            <Icon className={`h-4 w-4 shrink-0 ${cfg.text}`} />
            <span className="flex-1 leading-snug">{t.message}</span>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
              className="rounded p-0.5 text-slate-400 hover:text-white transition"
              aria-label="Cerrar aviso"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

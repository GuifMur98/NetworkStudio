"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import type { ToastDetail, ToastTone } from "@/lib/toast";

interface ActiveToast {
  id: string;
  message: string;
  tone: ToastTone;
  durationMs: number;
  remainingMs: number;
  startedAt: number;
}

const TONE_STYLES: Record<ToastTone, { border: string; icon: React.ComponentType<{ className?: string }>; text: string }> = {
  success: { border: "border-emerald-500/45 bg-[#071512]/95", icon: CheckCircle2, text: "text-emerald-300" },
  info: { border: "border-signal/45 bg-[#08131d]/95", icon: Info, text: "text-signal" },
  warning: { border: "border-amber-500/45 bg-[#181207]/95", icon: AlertTriangle, text: "text-amber-300" },
  error: { border: "border-rose-500/45 bg-[#19090d]/95", icon: XCircle, text: "text-rose-300" },
};

export function ToastContainer() {
  const [toasts, setToasts] = useState<ActiveToast[]>([]);
  const [paused, setPaused] = useState(false);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: string) => {
    const existing = timersRef.current.get(id);
    if (existing) {
      clearTimeout(existing);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const scheduleTimer = useCallback(
    (item: ActiveToast) => {
      const prevTimer = timersRef.current.get(item.id);
      if (prevTimer) clearTimeout(prevTimer);
      const timer = setTimeout(() => dismiss(item.id), Math.max(250, item.remainingMs));
      timersRef.current.set(item.id, timer);
    },
    [dismiss]
  );

  useEffect(() => {
    const handler = (ev: Event) => {
      const detail = (ev as CustomEvent<ToastDetail>).detail;
      if (!detail?.message) return;
      const durationMs = detail.durationMs || 2800;
      const item: ActiveToast = {
        id: detail.id || `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        message: detail.message,
        tone: detail.tone || "success",
        durationMs,
        remainingMs: durationMs,
        startedAt: Date.now(),
      };
      setToasts((prev) => [...prev.slice(-3), item]);
      if (!paused && !document.hidden) {
        scheduleTimer(item);
      }
    };

    window.addEventListener("ns:toast", handler);
    return () => window.removeEventListener("ns:toast", handler);
  }, [paused, scheduleTimer]);

  useEffect(() => {
    const pauseAll = () => {
      const now = Date.now();
      timersRef.current.forEach((timer) => clearTimeout(timer));
      timersRef.current.clear();
      setToasts((prev) =>
        prev.map((t) => ({
          ...t,
          remainingMs: Math.max(0, t.remainingMs - (now - t.startedAt)),
        }))
      );
    };

    const resumeAll = () => {
      const now = Date.now();
      setToasts((prev) => {
        const updated = prev.map((t) => ({ ...t, startedAt: now }));
        updated.forEach((t) => scheduleTimer(t));
        return updated;
      });
    };

    const onVisibility = () => {
      if (document.hidden) pauseAll();
      else if (!paused) resumeAll();
    };

    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [paused, scheduleTimer]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const handleMouseEnter = () => {
    setPaused(true);
    const now = Date.now();
    timersRef.current.forEach((timer) => clearTimeout(timer));
    timersRef.current.clear();
    setToasts((prev) =>
      prev.map((t) => ({
        ...t,
        remainingMs: Math.max(0, t.remainingMs - (now - t.startedAt)),
      }))
    );
  };

  const handleMouseLeave = () => {
    setPaused(false);
    const now = Date.now();
    setToasts((prev) => {
      const updated = prev.map((t) => ({ ...t, startedAt: now }));
      updated.forEach((t) => scheduleTimer(t));
      return updated;
    });
  };

  if (toasts.length === 0) return null;

  return (
    <div
      role="region"
      aria-label="Notificaciones"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="no-print fixed bottom-5 right-5 z-[70] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    >
      {toasts.map((t) => {
        const cfg = TONE_STYLES[t.tone];
        const Icon = cfg.icon;
        const isError = t.tone === "error";
        return (
          <div
            key={t.id}
            role={isError ? "alert" : "status"}
            aria-live={isError ? "assertive" : "polite"}
            className={`ns-toast pointer-events-auto relative flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 shadow-2xl backdrop-blur-md text-xs font-medium text-slate-100 after:content-[''] after:absolute after:inset-x-0 after:-bottom-2 after:h-2 ${cfg.border}`}
          >
            <Icon className={`h-4 w-4 shrink-0 ${cfg.text}`} />
            <span className="flex-1 leading-snug">{t.message}</span>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              className="rounded p-0.5 text-slate-400 hover:text-white transition-colors duration-150"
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

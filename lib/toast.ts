"use client";

export type ToastTone = "success" | "info" | "warning" | "error";

export interface ToastDetail {
  id?: string;
  message: string;
  tone?: ToastTone;
  durationMs?: number;
}

export function notifyToast(message: string, tone: ToastTone = "success", durationMs = 2600) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<ToastDetail>("ns:toast", {
      detail: {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        message,
        tone,
        durationMs,
      },
    })
  );
}

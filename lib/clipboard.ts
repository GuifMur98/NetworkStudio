"use client";

import type { NetworkStudioDesktopBridge } from "@/lib/desktop-bridge";

declare global {
  interface Window {
    networkstudioDesktop?: NetworkStudioDesktopBridge;
  }
}

/**
 * Copies text to the OS clipboard reliably in both Electron Desktop
 * (via native IPC bridge) and browsers over HTTPS, localhost, or LAN HTTP.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;

  if (typeof window !== "undefined" && window.networkstudioDesktop?.copyText) {
    try {
      const ok = await window.networkstudioDesktop.copyText(text);
      if (ok) return true;
    } catch {}
  }

  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {}
  }

  if (typeof document !== "undefined") {
    const prevFocus = document.activeElement as HTMLElement | null;
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.left = "-9999px";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    try {
      textarea.focus({ preventScroll: true });
      textarea.select();
      textarea.setSelectionRange(0, text.length);
      const copied = document.execCommand("copy");
      return copied;
    } catch {
      return false;
    } finally {
      document.body.removeChild(textarea);
      if (prevFocus && typeof prevFocus.focus === "function") {
        try {
          prevFocus.focus({ preventScroll: true });
        } catch {}
      }
    }
  }

  return false;
}

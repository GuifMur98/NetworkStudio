"use client";

export interface ExternalConsoleLaunchParams {
  host: string;
  port: number;
  consoleType?: string;
  nodeName?: string;
}

const STORAGE_KEY = "ns_external_console_cmd";

export function getSavedExternalConsoleTemplate(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

export function saveExternalConsoleTemplate(tpl: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, tpl.trim());
  } catch {}
}

function normalizeConsoleHost(rawHost: string): string | null {
  const host = String(rawHost ?? "").trim();
  if (!host) return null;
  if (/[\s/?#@\\\x00-\x1f\x7f]/.test(host)) return null;
  if (host.startsWith("[")) {
    return /^\[[^\[\]]+\]$/.test(host) ? host : null;
  }
  if (host.includes("]") || host.includes("[")) return null;
  if (host.includes(":")) {
    return `[${host}]`;
  }
  return host;
}

function isValidConsolePort(port: number): boolean {
  return Number.isInteger(port) && port >= 1 && port <= 65535;
}

export function buildExternalConsoleUri(
  host: string,
  port: number,
  consoleType = "telnet"
): string {
  const normalizedHost = normalizeConsoleHost(host);
  if (!normalizedHost || !isValidConsolePort(port)) {
    return "";
  }
  const ct = (consoleType || "telnet").toLowerCase().trim();
  const tpl = getSavedExternalConsoleTemplate();
  if (tpl && tpl.includes("://")) {
    const scheme = tpl.split("://")[0]?.toLowerCase() || "";
    if (!["javascript", "data", "file", "vbscript"].includes(scheme)) {
      return tpl
        .replace(/\{host\}/gi, normalizedHost)
        .replace(/\{port\}/gi, String(port));
    }
  }
  if (ct === "ssh") return `ssh://${normalizedHost}:${port}`;
  if (ct === "vnc") return `vnc://${normalizedHost}:${port}`;
  if (ct === "spice") return `spice://${normalizedHost}:${port}`;
  if (ct === "http" || ct === "https") return `${ct}://${normalizedHost}:${port}`;
  return `telnet://${normalizedHost}:${port}`;
}

export async function launchExternalConsole(
  params: ExternalConsoleLaunchParams
): Promise<{ ok: boolean; error?: string }> {
  const normalizedHost = normalizeConsoleHost(params.host);
  if (!normalizedHost || !isValidConsolePort(params.port)) {
    return { ok: false, error: "Host o puerto de consola inválido." };
  }
  const ct = (params.consoleType || "telnet").toLowerCase();
  const cmdTpl = getSavedExternalConsoleTemplate();

  const bridge = (window as any)?.networkstudioDesktop;
  if (bridge?.launchExternalConsole) {
    const res = await bridge.launchExternalConsole({
      host: normalizedHost,
      port: params.port,
      consoleType: ct,
      nodeName: params.nodeName,
      commandTemplate: cmdTpl || undefined,
    });
    if (res?.ok) return { ok: true };
  }

  const uri = buildExternalConsoleUri(normalizedHost, params.port, ct);
  if (!uri) {
    return { ok: false, error: "URI de consola externa inválida." };
  }
  const a = document.createElement("a");
  a.href = uri;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  return { ok: true };
}

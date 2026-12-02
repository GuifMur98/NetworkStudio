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

export function buildExternalConsoleUri(
  host: string,
  port: number,
  consoleType = "telnet"
): string {
  const ct = (consoleType || "telnet").toLowerCase();
  const tpl = getSavedExternalConsoleTemplate();
  if (tpl && tpl.includes("://")) {
    return tpl
      .replace(/\{host\}/gi, host)
      .replace(/\{port\}/gi, String(port));
  }
  if (ct === "vnc") return `vnc://${host}:${port}`;
  if (ct === "spice") return `spice://${host}:${port}`;
  if (ct === "http" || ct === "https") return `${ct}://${host}:${port}`;
  return `telnet://${host}:${port}`;
}

export async function launchExternalConsole(
  params: ExternalConsoleLaunchParams
): Promise<{ ok: boolean; error?: string }> {
  const ct = (params.consoleType || "telnet").toLowerCase();
  const cmdTpl = getSavedExternalConsoleTemplate();

  const bridge = (window as any)?.networkstudioDesktop;
  if (bridge?.launchExternalConsole) {
    const res = await bridge.launchExternalConsole({
      host: params.host,
      port: params.port,
      consoleType: ct,
      nodeName: params.nodeName,
      commandTemplate: cmdTpl || undefined,
    });
    if (res?.ok) return { ok: true };
  }

  const uri = buildExternalConsoleUri(params.host, params.port, ct);
  const a = document.createElement("a");
  a.href = uri;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  return { ok: true };
}

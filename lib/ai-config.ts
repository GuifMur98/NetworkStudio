import { getRuntimeConfig } from "@/lib/settings";

export interface AiConfig {
  provider: "auto" | "ollama" | "gemini" | "local";
  ollamaBaseUrl: string;
  ollamaModel: string;
  geminiModel: string;
  hasGeminiKey: boolean;
  geminiApiKey: string;
}

export function readAiConfig(): AiConfig {
  const cfg = getRuntimeConfig();
  return {
    provider: cfg.aiProvider,
    ollamaBaseUrl: cfg.ollamaBaseUrl,
    ollamaModel: cfg.ollamaModel,
    geminiModel: cfg.geminiModel,
    hasGeminiKey: cfg.geminiApiKey.trim().length > 0,
    geminiApiKey: cfg.geminiApiKey,
  };
}

export async function discoverOllama(
  baseUrl: string
): Promise<{ online: boolean; models: string[]; error?: string }> {
  try {
    const res = await fetch(`${baseUrl.replace(/\/+$/, "")}/api/tags`, {
      signal: AbortSignal.timeout(3000),
      cache: "no-store",
    });
    if (!res.ok) {
      return { online: false, models: [], error: `HTTP ${res.status}` };
    }
    const data = await res.json();
    const models = Array.isArray(data.models)
      ? data.models.map((m: any) => String(m.name || m.model)).filter(Boolean)
      : [];
    return { online: true, models };
  } catch (err: any) {
    return { online: false, models: [], error: err?.message || "No accesible" };
  }
}

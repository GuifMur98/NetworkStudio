import { getRuntimeConfig } from "@/lib/settings";

export const DEFAULT_GEMINI_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.5-pro",
  "gemini-2.0-flash",
  "gemini-2.0-flash-lite",
];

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

export async function discoverGemini(apiKeyOverride?: string): Promise<{
  online: boolean;
  hasKey: boolean;
  models: string[];
  source: "api" | "fallback";
  error?: string;
}> {
  const cfg = readAiConfig();
  const key = (apiKeyOverride || cfg.geminiApiKey || "").trim();

  if (!key) {
    return {
      online: false,
      hasKey: false,
      models: [...DEFAULT_GEMINI_MODELS],
      source: "fallback",
    };
  }

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`,
      {
        signal: AbortSignal.timeout(5000),
        cache: "no-store",
      }
    );

    if (!res.ok) {
      return {
        online: false,
        hasKey: true,
        models: [...DEFAULT_GEMINI_MODELS],
        source: "fallback",
        error: `Gemini API HTTP ${res.status}`,
      };
    }

    const data = await res.json();
    const rawModels: any[] = Array.isArray(data.models) ? data.models : [];
    const discovered = rawModels
      .filter((m) => {
        const name = String(m.name || "").toLowerCase();
        const methods: string[] = Array.isArray(m.supportedGenerationMethods)
          ? m.supportedGenerationMethods
          : [];
        return (
          name.includes("gemini") &&
          !name.includes("embedding") &&
          !name.includes("imagen") &&
          !name.includes("veo") &&
          !name.includes("tts") &&
          !name.includes("aqa") &&
          methods.includes("generateContent")
        );
      })
      .map((m) => String(m.name).replace(/^models\//, ""));

    const unique = Array.from(new Set(discovered));
    unique.sort((a, b) => {
      const score = (id: string) => {
        if (id === "gemini-2.5-flash") return 0;
        if (id === "gemini-2.5-pro") return 1;
        if (id.includes("2.5")) return 2;
        if (id.includes("2.0")) return 3;
        return 4;
      };
      return score(a) - score(b) || a.localeCompare(b);
    });

    return {
      online: true,
      hasKey: true,
      models: unique.length > 0 ? unique : [...DEFAULT_GEMINI_MODELS],
      source: unique.length > 0 ? "api" : "fallback",
    };
  } catch (err: any) {
    return {
      online: false,
      hasKey: true,
      models: [...DEFAULT_GEMINI_MODELS],
      source: "fallback",
      error: err?.message || "No se pudo consultar Gemini API",
    };
  }
}

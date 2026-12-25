import fs from "node:fs";
import path from "node:path";
import { getDb, getDbPath } from "@/lib/db";
import { isSafeHttpUrl, isValidGithubRepo, stripEnvNewlines } from "@/lib/security";

export const DEFAULT_OVA_DOWNLOAD_URL =
  "https://1drv.ms/u/c/c5518c3b5fdcfc34/IQAs48wN4eVjR4DueR9SpNqFAX_xzPe2a4Oc1k1KMXaI5CE?e=ik4Sz7";

export interface RuntimeConfig {
  gns3Host: string;
  gns3User: string;
  gns3Pass: string;
  ovaDownloadUrl: string;
  aiProvider: "auto" | "ollama" | "gemini" | "local";
  ollamaBaseUrl: string;
  ollamaModel: string;
  geminiModel: string;
  geminiApiKey: string;
  githubRepo: string;
  setupCompleted: boolean;
}

export interface PublicRuntimeConfig {
  gns3Host: string;
  gns3User: string;
  hasGns3Pass: boolean;
  ovaDownloadUrl: string;
  aiProvider: "auto" | "ollama" | "gemini" | "local";
  ollamaBaseUrl: string;
  ollamaModel: string;
  geminiModel: string;
  hasGeminiKey: boolean;
  githubRepo: string;
  setupCompleted: boolean;
  needsSetup: boolean;
  dbPath: string;
  isPackaged: boolean;
  sources: Record<string, "sqlite" | "env" | "default">;
}

export function normalizeHostUrl(raw: string): string {
  const trimmed = (raw || "").trim().replace(/\/+$/, "");
  if (!trimmed) return "http://localhost:80";
  return trimmed.startsWith("http://") || trimmed.startsWith("https://")
    ? trimmed
    : `http://${trimmed}`;
}

export function getRuntimeConfig(): RuntimeConfig {
  const db = getDb();
  const rows = db.prepare("SELECT key, value FROM user_settings").all() as {
    key: string;
    value: string;
  }[];
  const map: Record<string, string> = {};
  for (const r of rows) {
    map[r.key] = r.value;
  }

  const rawProv = (map.ai_provider || process.env.AI_PROVIDER || "auto").toLowerCase();
  const aiProvider: RuntimeConfig["aiProvider"] =
    rawProv === "ollama" || rawProv === "gemini" || rawProv === "local" ? rawProv : "auto";

  const gns3Host = normalizeHostUrl(
    map.gns3_host || process.env.GNS3_HOST || "http://localhost:80"
  );

  return {
    gns3Host,
    gns3User: map.gns3_user ?? process.env.GNS3_USER ?? "admin",
    gns3Pass: map.gns3_pass ?? process.env.GNS3_PASS ?? "",
    ovaDownloadUrl:
      map.ova_download_url || process.env.OVA_DOWNLOAD_URL || DEFAULT_OVA_DOWNLOAD_URL,
    aiProvider,
    ollamaBaseUrl: (
      map.ollama_base_url ||
      process.env.OLLAMA_BASE_URL ||
      "http://localhost:11434"
    ).replace(/\/+$/, ""),
    ollamaModel: map.ollama_model ?? process.env.OLLAMA_MODEL ?? "",
    geminiModel: map.gemini_model || process.env.GEMINI_MODEL || "gemini-2.5-flash",
    geminiApiKey: map.gemini_api_key ?? process.env.GEMINI_API_KEY ?? "",
    githubRepo: map.github_repo || process.env.GITHUB_REPO || "GuifMur98/NetworkStudio",
    setupCompleted: map.setup_completed === "1",
  };
}

export function getPublicRuntimeConfig(): PublicRuntimeConfig {
  const db = getDb();
  const rows = db.prepare("SELECT key, value FROM user_settings").all() as {
    key: string;
    value: string;
  }[];
  const sqliteKeys = new Set(rows.map((r) => r.key));
  const cfg = getRuntimeConfig();

  const src = (sqliteKey: string, envVal?: string): "sqlite" | "env" | "default" => {
    if (sqliteKeys.has(sqliteKey)) return "sqlite";
    if (envVal && envVal.trim().length > 0) return "env";
    return "default";
  };

  const hasGns3Configured =
    cfg.setupCompleted ||
    sqliteKeys.has("gns3_host") ||
    Boolean(process.env.GNS3_HOST && process.env.GNS3_HOST.trim().length > 0) ||
    cfg.gns3Host !== "http://localhost:80";

  return {
    gns3Host: cfg.gns3Host,
    gns3User: cfg.gns3User,
    hasGns3Pass: cfg.gns3Pass.length > 0,
    ovaDownloadUrl: cfg.ovaDownloadUrl,
    aiProvider: cfg.aiProvider,
    ollamaBaseUrl: cfg.ollamaBaseUrl,
    ollamaModel: cfg.ollamaModel,
    geminiModel: cfg.geminiModel,
    hasGeminiKey: cfg.geminiApiKey.trim().length > 0,
    githubRepo: cfg.githubRepo,
    setupCompleted: cfg.setupCompleted,
    needsSetup: !hasGns3Configured,
    dbPath: getDbPath(),
    isPackaged: process.env.NETWORKSTUDIO_PACKAGED === "1",
    sources: {
      gns3Host: src("gns3_host", process.env.GNS3_HOST),
      gns3User: src("gns3_user", process.env.GNS3_USER),
      gns3Pass: src("gns3_pass", process.env.GNS3_PASS),
      ovaDownloadUrl: src("ova_download_url", process.env.OVA_DOWNLOAD_URL),
      aiProvider: src("ai_provider", process.env.AI_PROVIDER),
      ollamaBaseUrl: src("ollama_base_url", process.env.OLLAMA_BASE_URL),
      ollamaModel: src("ollama_model", process.env.OLLAMA_MODEL),
      geminiModel: src("gemini_model", process.env.GEMINI_MODEL),
      geminiApiKey: src("gemini_api_key", process.env.GEMINI_API_KEY),
      githubRepo: src("github_repo", process.env.GITHUB_REPO),
    },
  };
}

export function getGns3HostMeta() {
  const cfg = getRuntimeConfig();
  const parsed = new URL(cfg.gns3Host);
  const port = parsed.port || (parsed.protocol === "https:" ? "443" : "80");
  return {
    baseUrl: `${parsed.protocol}//${parsed.hostname}:${port}`,
    hostname: parsed.hostname,
    user: cfg.gns3User,
    pass: cfg.gns3Pass,
  };
}

export interface UpdateRuntimeConfigInput {
  gns3Host?: string;
  gns3User?: string;
  gns3Pass?: string;
  clearGns3Pass?: boolean;
  ovaDownloadUrl?: string;
  aiProvider?: string;
  ollamaBaseUrl?: string;
  ollamaModel?: string;
  geminiModel?: string;
  geminiApiKey?: string;
  clearGeminiKey?: boolean;
  githubRepo?: string;
  setupCompleted?: boolean;
  syncEnvFile?: boolean;
}

export function saveRuntimeConfig(input: UpdateRuntimeConfigInput): {
  config: PublicRuntimeConfig;
  syncedEnvPath: string | null;
} {
  const db = getDb();
  const upsert = db.prepare(`
    INSERT INTO user_settings (key, value, updated_at)
    VALUES (?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(key) DO UPDATE SET
      value = excluded.value,
      updated_at = CURRENT_TIMESTAMP
  `);

  if (typeof input.gns3Host === "string" && input.gns3Host.trim()) {
    const normalizedGns3 = normalizeHostUrl(input.gns3Host);
    if (isSafeHttpUrl(normalizedGns3)) {
      upsert.run("gns3_host", normalizedGns3);
    }
  }
  if (typeof input.gns3User === "string") {
    upsert.run("gns3_user", input.gns3User.trim() || "admin");
  }
  if (input.clearGns3Pass) {
    upsert.run("gns3_pass", "");
  } else if (typeof input.gns3Pass === "string" && input.gns3Pass.length > 0) {
    upsert.run("gns3_pass", input.gns3Pass);
  }
  if (typeof input.ovaDownloadUrl === "string") {
    const trimmedUrl = input.ovaDownloadUrl.trim();
    if (!trimmedUrl) {
      upsert.run("ova_download_url", DEFAULT_OVA_DOWNLOAD_URL);
    } else if (isSafeHttpUrl(trimmedUrl)) {
      upsert.run("ova_download_url", trimmedUrl);
    }
  }

  if (typeof input.aiProvider === "string") {
    const p = input.aiProvider.toLowerCase();
    upsert.run(
      "ai_provider",
      p === "ollama" || p === "gemini" || p === "local" || p === "auto" ? p : "auto"
    );
  }
  if (typeof input.ollamaBaseUrl === "string") {
    const normalizedOllama = normalizeHostUrl(input.ollamaBaseUrl || "http://localhost:11434");
    if (isSafeHttpUrl(normalizedOllama)) {
      upsert.run("ollama_base_url", normalizedOllama);
    }
  }
  if (typeof input.ollamaModel === "string") {
    upsert.run("ollama_model", input.ollamaModel.trim());
  }
  if (typeof input.geminiModel === "string") {
    upsert.run("gemini_model", input.geminiModel.trim() || "gemini-2.5-flash");
  }
  if (input.clearGeminiKey) {
    upsert.run("gemini_api_key", "");
  } else if (typeof input.geminiApiKey === "string" && input.geminiApiKey.trim().length > 0) {
    upsert.run("gemini_api_key", input.geminiApiKey.trim());
  }
  if (typeof input.githubRepo === "string" && isValidGithubRepo(input.githubRepo)) {
    upsert.run("github_repo", input.githubRepo.trim());
  }
  if (typeof input.setupCompleted === "boolean") {
    upsert.run("setup_completed", input.setupCompleted ? "1" : "0");
  }

  let syncedEnvPath: string | null = null;
  if (input.syncEnvFile && process.env.NETWORKSTUDIO_PACKAGED !== "1") {
    try {
      const full = getRuntimeConfig();
      const targetEnv = path.resolve(process.cwd(), ".env.local");
      const content = [
        "# Generado desde NetworkStudio UI (/settings)",
        `GNS3_HOST=${stripEnvNewlines(full.gns3Host)}`,
        `GNS3_USER=${stripEnvNewlines(full.gns3User)}`,
        `GNS3_PASS=${stripEnvNewlines(full.gns3Pass)}`,
        `OVA_DOWNLOAD_URL=${stripEnvNewlines(full.ovaDownloadUrl)}`,
        `NEXT_PUBLIC_GNS3_HOST=${stripEnvNewlines(full.gns3Host)}`,
        `AI_PROVIDER=${stripEnvNewlines(full.aiProvider)}`,
        `OLLAMA_BASE_URL=${stripEnvNewlines(full.ollamaBaseUrl)}`,
        `OLLAMA_MODEL=${stripEnvNewlines(full.ollamaModel)}`,
        `GEMINI_MODEL=${stripEnvNewlines(full.geminiModel)}`,
        `GEMINI_API_KEY=${stripEnvNewlines(full.geminiApiKey)}`,
        `GITHUB_REPO=${stripEnvNewlines(full.githubRepo)}`,
        "",
      ].join("\n");
      fs.writeFileSync(targetEnv, content, "utf8");
      syncedEnvPath = targetEnv;
    } catch (err) {
      console.warn("No se pudo sincronizar .env.local:", err);
    }
  }

  return { config: getPublicRuntimeConfig(), syncedEnvPath };
}

export function resetSettingsToEnvDefaults(): PublicRuntimeConfig {
  const db = getDb();
  db.prepare(
    `DELETE FROM user_settings WHERE key IN (
      'gns3_host', 'gns3_user', 'gns3_pass', 'ova_download_url',
      'ai_provider', 'ollama_base_url', 'ollama_model',
      'gemini_model', 'gemini_api_key', 'github_repo', 'setup_completed'
    )`
  ).run();
  return getPublicRuntimeConfig();
}

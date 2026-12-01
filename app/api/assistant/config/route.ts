import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readAiConfig, discoverOllama } from "@/lib/ai-config";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { geminiApiKey: _omit, ...config } = readAiConfig();
    const { searchParams } = new URL(req.url);
    const discover = searchParams.get("discover");
    const customUrl = searchParams.get("ollamaUrl");

    if (discover === "ollama") {
      const targetUrl = (customUrl || config.ollamaBaseUrl).replace(/\/+$/, "");
      const probe = await discoverOllama(targetUrl);
      return NextResponse.json({
        ...config,
        ollamaOnline: probe.online,
        ollamaModels: probe.models,
        ollamaError: probe.error || null,
      });
    }

    return NextResponse.json(config);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { provider, ollamaBaseUrl, ollamaModel, geminiModel } = body;

    const validProvider =
      provider === "ollama" || provider === "gemini" || provider === "local" || provider === "auto"
        ? provider
        : "auto";

    const db = getDb();
    const upsert = db.prepare(`
      INSERT INTO user_settings (key, value, updated_at)
      VALUES (?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(key) DO UPDATE SET
        value = excluded.value,
        updated_at = CURRENT_TIMESTAMP
    `);

    upsert.run("ai_provider", validProvider);
    if (typeof ollamaBaseUrl === "string") {
      upsert.run("ollama_base_url", ollamaBaseUrl.trim().replace(/\/+$/, "") || "http://localhost:11434");
    }
    if (typeof ollamaModel === "string") {
      upsert.run("ollama_model", ollamaModel.trim());
    }
    if (typeof geminiModel === "string") {
      upsert.run("gemini_model", geminiModel.trim() || "gemini-2.5-flash");
    }

    const { geminiApiKey: _omit, ...safeConfig } = readAiConfig();
    return NextResponse.json({ success: true, config: safeConfig });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

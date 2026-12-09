import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readAiConfig, discoverOllama, discoverGemini } from "@/lib/ai-config";
import { isSafeHttpUrl } from "@/lib/security";

export const dynamic = "force-dynamic";

async function runDiscovery(
  discoverMode: string,
  ollamaUrl: string,
  geminiKeyOverride?: string
) {
  const wantOllama = discoverMode === "ollama" || discoverMode === "all" || discoverMode === "1";
  const wantGemini = discoverMode === "gemini" || discoverMode === "all" || discoverMode === "1";

  const [ollamaProbe, geminiProbe] = await Promise.all([
    wantOllama ? discoverOllama(ollamaUrl) : Promise.resolve(null),
    wantGemini ? discoverGemini(geminiKeyOverride) : Promise.resolve(null),
  ]);

  return {
    ...(ollamaProbe
      ? {
          ollamaOnline: ollamaProbe.online,
          ollamaModels: ollamaProbe.models,
          ollamaError: ollamaProbe.error || null,
        }
      : {}),
    ...(geminiProbe
      ? {
          geminiOnline: geminiProbe.online,
          geminiModels: geminiProbe.models,
          geminiModelsSource: geminiProbe.source,
          geminiError: geminiProbe.error || null,
        }
      : {}),
  };
}

export async function GET(req: Request) {
  try {
    const { geminiApiKey: _omit, ...config } = readAiConfig();
    const { searchParams } = new URL(req.url);
    const discover = searchParams.get("discover");
    const customUrl = searchParams.get("ollamaUrl");

    if (discover) {
      const targetUrl = (customUrl || config.ollamaBaseUrl).replace(/\/+$/, "");
      if (!isSafeHttpUrl(targetUrl)) {
        return NextResponse.json({ error: "URL de Ollama inválida" }, { status: 400 });
      }
      const probe = await runDiscovery(discover, targetUrl);
      return NextResponse.json({
        ...config,
        ...probe,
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

    if (body.action === "discover") {
      const { geminiApiKey: savedKey, ...config } = readAiConfig();
      const targetUrl = (body.ollamaBaseUrl || config.ollamaBaseUrl).replace(/\/+$/, "");
      if (!isSafeHttpUrl(targetUrl)) {
        return NextResponse.json({ error: "URL de Ollama inválida" }, { status: 400 });
      }
      const keyOverride =
        typeof body.geminiApiKey === "string" && body.geminiApiKey.trim().length > 0
          ? body.geminiApiKey.trim()
          : savedKey;
      const probe = await runDiscovery(body.target || "all", targetUrl, keyOverride);
      return NextResponse.json({
        ...config,
        ...probe,
      });
    }

    const { provider, ollamaBaseUrl, ollamaModel, geminiModel, geminiApiKey } = body;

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
    if (typeof geminiApiKey === "string" && geminiApiKey.trim().length > 0) {
      upsert.run("gemini_api_key", geminiApiKey.trim());
    }

    const { geminiApiKey: _omit, ...safeConfig } = readAiConfig();
    return NextResponse.json({ success: true, config: safeConfig });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

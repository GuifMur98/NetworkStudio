import { NextResponse } from "next/server";
import { readAiConfig, discoverOllama, discoverGemini } from "@/lib/ai-config";
import { isSafeHttpUrl } from "@/lib/security";
import { parseJsonBody } from "@/lib/api-validation";
import { normalizeHostUrl, saveRuntimeConfig } from "@/lib/settings";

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
    const parsed = await parseJsonBody<Record<string, any>>(req);
    if (!parsed.ok) return parsed.response;
    const body = parsed.data;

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

    const { provider, ollamaBaseUrl, ollamaModel, geminiModel, geminiApiKey, clearGeminiKey } = body;

    let normalizedOllamaUrl: string | undefined;
    if (typeof ollamaBaseUrl === "string") {
      normalizedOllamaUrl = normalizeHostUrl(ollamaBaseUrl || "http://localhost:11434");
      if (!isSafeHttpUrl(normalizedOllamaUrl)) {
        return NextResponse.json({ error: "URL de Ollama inválida" }, { status: 400 });
      }
    }

    saveRuntimeConfig({
      aiProvider: typeof provider === "string" ? provider : "auto",
      ollamaBaseUrl: normalizedOllamaUrl,
      ollamaModel: typeof ollamaModel === "string" ? ollamaModel : undefined,
      geminiModel: typeof geminiModel === "string" ? geminiModel : undefined,
      geminiApiKey: typeof geminiApiKey === "string" ? geminiApiKey : undefined,
      clearGeminiKey: Boolean(clearGeminiKey),
    });

    const { geminiApiKey: _omit, ...safeConfig } = readAiConfig();
    return NextResponse.json({ success: true, config: safeConfig });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

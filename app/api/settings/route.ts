import fs from "node:fs";
import { NextResponse } from "next/server";
import { getDb, getDbPath } from "@/lib/db";
import { GNS3Client, resetGNS3ClientCache } from "@/lib/gns3-client";
import {
  getPublicRuntimeConfig,
  getRuntimeConfig,
  resetSettingsToEnvDefaults,
  saveRuntimeConfig,
} from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const download = searchParams.get("download");

    if (download === "db") {
      const db = getDb();
      try {
        db.pragma("wal_checkpoint(TRUNCATE)");
      } catch {}
      const buf = fs.readFileSync(getDbPath());
      return new Response(new Uint8Array(buf), {
        headers: {
          "Content-Type": "application/octet-stream",
          "Content-Disposition": 'attachment; filename="networkstudio-backup.db"',
          "Cache-Control": "no-store",
        },
      });
    }

    if (download === "env") {
      const cfg = getPublicRuntimeConfig();
      const lines = [
        "# Exportación de configuración NetworkStudio",
        `GNS3_HOST=${cfg.gns3Host}`,
        `GNS3_USER=${cfg.gns3User}`,
        "GNS3_PASS=********",
        `OVA_DOWNLOAD_URL=${cfg.ovaDownloadUrl}`,
        `NEXT_PUBLIC_GNS3_HOST=${cfg.gns3Host}`,
        `AI_PROVIDER=${cfg.aiProvider}`,
        `OLLAMA_BASE_URL=${cfg.ollamaBaseUrl}`,
        `OLLAMA_MODEL=${cfg.ollamaModel}`,
        `GEMINI_MODEL=${cfg.geminiModel}`,
        `GITHUB_REPO=${cfg.githubRepo}`,
        "",
      ].join("\n");
      return new Response(lines, {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Content-Disposition": 'attachment; filename="networkstudio.env.txt"',
          "Cache-Control": "no-store",
        },
      });
    }

    return NextResponse.json(getPublicRuntimeConfig());
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const action = body.action || "save";

    if (action === "test_gns3") {
      const current = getRuntimeConfig();
      const rawHost = (body.gns3Host || current.gns3Host || "").trim();
      const testHost =
        rawHost.startsWith("http://") || rawHost.startsWith("https://")
          ? rawHost
          : `http://${rawHost}`;
      const testUser = typeof body.gns3User === "string" ? body.gns3User.trim() : current.gns3User;
      const testPass =
        typeof body.gns3Pass === "string" && body.gns3Pass.length > 0
          ? body.gns3Pass
          : body.clearGns3Pass
          ? ""
          : current.gns3Pass;

      const tempClient = new GNS3Client(testHost, testUser, testPass);
      const status = await tempClient.checkStatus();
      if (!status.online) {
        return NextResponse.json({
          online: false,
          error: status.error || "No se pudo conectar con GNS3",
          testedHost: testHost,
        });
      }
      const templates = await tempClient.getTemplates().catch(() => []);
      return NextResponse.json({
        online: true,
        version: status.version,
        templatesCount: templates.length,
        templates: templates.map((t) => t.name),
        testedHost: testHost,
      });
    }

    if (action === "reset_env") {
      const config = resetSettingsToEnvDefaults();
      resetGNS3ClientCache();
      return NextResponse.json({ success: true, config });
    }

    const { config, syncedEnvPath } = saveRuntimeConfig(body);
    resetGNS3ClientCache();
    return NextResponse.json({ success: true, config, syncedEnvPath });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

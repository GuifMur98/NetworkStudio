import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import Database from "better-sqlite3";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { GNS3Client, resetGNS3ClientCache } from "@/lib/gns3-client";
import { isSafeHttpUrl, isSameOriginUrl, stripEnvNewlines } from "@/lib/security";
import { parseJsonBody } from "@/lib/api-validation";
import {
  getPublicRuntimeConfig,
  getRuntimeConfig,
  normalizeHostUrl,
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
      const tmpPath = path.join(os.tmpdir(), `networkstudio-backup-${crypto.randomUUID()}.db`);
      try {
        try {
          db.pragma("wal_checkpoint(TRUNCATE)");
        } catch {}
        await db.backup(tmpPath);
        // Redact plaintext secrets before exporting SQLite backup
        const exportDb = new Database(tmpPath);
        try {
          exportDb
            .prepare("DELETE FROM user_settings WHERE key IN ('gns3_pass', 'gemini_api_key')")
            .run();
          exportDb.pragma("journal_mode = DELETE");
        } finally {
          exportDb.close();
        }
        const buf = await fs.promises.readFile(tmpPath);
        return new Response(new Uint8Array(buf), {
          headers: {
            "Content-Type": "application/octet-stream",
            "Content-Disposition": 'attachment; filename="networkstudio-backup.db"',
            "Cache-Control": "no-store",
          },
        });
      } finally {
        for (const ext of ["", "-wal", "-shm"]) {
          try {
            await fs.promises.unlink(`${tmpPath}${ext}`);
          } catch {}
        }
      }
    }

    if (download === "env") {
      const cfg = getPublicRuntimeConfig();
      const lines = [
        "# Exportación de configuración NetworkStudio",
        `GNS3_HOST=${stripEnvNewlines(cfg.gns3Host)}`,
        `GNS3_USER=${stripEnvNewlines(cfg.gns3User)}`,
        "GNS3_PASS=********",
        `OVA_DOWNLOAD_URL=${stripEnvNewlines(cfg.ovaDownloadUrl)}`,
        `NEXT_PUBLIC_GNS3_HOST=${stripEnvNewlines(cfg.gns3Host)}`,
        `AI_PROVIDER=${stripEnvNewlines(cfg.aiProvider)}`,
        `OLLAMA_BASE_URL=${stripEnvNewlines(cfg.ollamaBaseUrl)}`,
        `OLLAMA_MODEL=${stripEnvNewlines(cfg.ollamaModel)}`,
        `GEMINI_MODEL=${stripEnvNewlines(cfg.geminiModel)}`,
        `GITHUB_REPO=${stripEnvNewlines(cfg.githubRepo)}`,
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
    const parsed = await parseJsonBody<Record<string, any>>(req);
    if (!parsed.ok) return parsed.response;
    const body = parsed.data;
    const action = body.action || "save";

    if (action === "test_gns3") {
      const current = getRuntimeConfig();
      const testHost = normalizeHostUrl(
        typeof body.gns3Host === "string" && body.gns3Host.trim()
          ? body.gns3Host
          : current.gns3Host
      );
      if (!isSafeHttpUrl(testHost)) {
        return NextResponse.json({ online: false, error: "URL de GNS3 inválida" }, { status: 400 });
      }
      const testUser = typeof body.gns3User === "string" ? body.gns3User.trim() : current.gns3User;
      const sameTargetOrigin = isSameOriginUrl(testHost, current.gns3Host);
      const testPass =
        typeof body.gns3Pass === "string" && body.gns3Pass.length > 0
          ? body.gns3Pass
          : body.clearGns3Pass || !sameTargetOrigin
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

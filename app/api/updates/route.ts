import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { isValidGithubRepo } from "@/lib/security";
import { getRuntimeConfig } from "@/lib/settings";

export const dynamic = "force-dynamic";

const UPDATES_CACHE_TTL_MS = 10 * 60 * 1000;
const updatesCache = new Map<string, { payload: any; cachedAt: number }>();

function readAppVersion(): string {
  try {
    const pkgPath = path.resolve(process.cwd(), "package.json");
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
    return pkg.version || "1.0.0";
  } catch {
    return "1.0.0";
  }
}

function compareSemver(a: string, b: string): number {
  const pa = a.replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    const da = pa[i] || 0;
    const db = pb[i] || 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}

export async function GET(req: Request) {
  const currentVersion = readAppVersion();
  const cfg = getRuntimeConfig();
  const rawRepo = cfg.githubRepo || "GuifMur98/NetworkStudio";
  const repo = isValidGithubRepo(rawRepo) ? rawRepo.trim() : "GuifMur98/NetworkStudio";
  const force = new URL(req.url).searchParams.get("force") === "1";
  const cacheKey = `${repo}@${currentVersion}`;

  const cached = updatesCache.get(cacheKey);
  if (!force && cached && Date.now() - cached.cachedAt < UPDATES_CACHE_TTL_MS) {
    return NextResponse.json({ ...cached.payload, cached: true });
  }

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": `NetworkStudio/${currentVersion}`,
  };

  try {
    const relRes = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers,
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });

    if (relRes.ok) {
      const rel = await relRes.json();
      const latestTag = String(rel.tag_name || "").replace(/^v/i, "");
      const assets = Array.isArray(rel.assets) ? rel.assets : [];
      const setupAsset =
        assets.find((a: any) => /setup.*\.exe$/i.test(a.name)) ||
        assets.find((a: any) => /\.exe$/i.test(a.name));

      const payload = {
        repo,
        currentVersion,
        latestVersion: latestTag || currentVersion,
        updateAvailable: latestTag ? compareSemver(latestTag, currentVersion) > 0 : false,
        releaseName: rel.name || rel.tag_name,
        releaseNotes: rel.body || "",
        publishedAt: rel.published_at || null,
        releaseUrl: rel.html_url || `https://github.com/${repo}/releases`,
        downloadUrl: setupAsset?.browser_download_url || rel.html_url || null,
        downloadSizeMb: setupAsset?.size ? Math.round((setupAsset.size / 1024 / 1024) * 10) / 10 : null,
        source: "github-release",
      };
      updatesCache.set(cacheKey, { payload, cachedAt: Date.now() });
      return NextResponse.json(payload);
    }

    // Fallback to tags if repo exists without published releases yet
    const tagsRes = await fetch(`https://api.github.com/repos/${repo}/tags`, {
      headers,
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });

    if (tagsRes.ok) {
      const tags = await tagsRes.json();
      const firstTag = Array.isArray(tags) && tags.length > 0 ? String(tags[0].name || "") : "";
      const cleanTag = firstTag.replace(/^v/i, "");
      return NextResponse.json({
        repo,
        currentVersion,
        latestVersion: cleanTag || currentVersion,
        updateAvailable: cleanTag ? compareSemver(cleanTag, currentVersion) > 0 : false,
        releaseName: firstTag || `v${currentVersion}`,
        releaseNotes: firstTag
          ? "Tag detectado en el repositorio (sin artefactos Release publicados aún)."
          : "Repositorio conectado sin releases publicados todavía.",
        publishedAt: null,
        releaseUrl: `https://github.com/${repo}/releases`,
        downloadUrl: null,
        downloadSizeMb: null,
        source: "github-tags",
      });
    }

    return NextResponse.json({
      repo,
      currentVersion,
      latestVersion: currentVersion,
      updateAvailable: false,
      releaseNotes: "Aún no se han publicado releases en GitHub o el repositorio está vacío/privado.",
      releaseUrl: `https://github.com/${repo}/releases`,
      downloadUrl: null,
      source: "offline-fallback",
    });
  } catch (err: any) {
    return NextResponse.json({
      repo,
      currentVersion,
      latestVersion: currentVersion,
      updateAvailable: false,
      releaseUrl: `https://github.com/${repo}/releases`,
      downloadUrl: null,
      source: "error",
      error: err?.message || "No se pudo consultar GitHub",
    });
  }
}

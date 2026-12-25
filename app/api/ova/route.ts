import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { NextRequest, NextResponse } from "next/server";
import { isAllowedOvaTargetDir, isPathInside, isSafeHttpUrl } from "@/lib/security";
import { parseJsonBody } from "@/lib/api-validation";
import { getRuntimeConfig } from "@/lib/settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MIN_RECOMMENDED_FREE_GB = 45;

type OvaJobStatus =
  | "idle"
  | "downloading"
  | "paused"
  | "completed"
  | "error"
  | "cancelled";

interface OvaJobState {
  status: OvaJobStatus;
  url: string;
  filename: string;
  targetDir: string;
  partPath: string;
  finalPath: string;
  downloadedBytes: number;
  totalBytes: number;
  percent: number;
  speedMbps: number;
  etaSeconds: number | null;
  error: string | null;
  updatedAt: number;
}

interface InternalJobRuntime {
  state: OvaJobState;
  controller: AbortController | null;
  abortReason: "pause" | "cancel" | null;
}

const DEFAULT_STATE: OvaJobState = {
  status: "idle",
  url: "",
  filename: "GNS3 VM.ova",
  targetDir: "",
  partPath: "",
  finalPath: "",
  downloadedBytes: 0,
  totalBytes: 0,
  percent: 0,
  speedMbps: 0,
  etaSeconds: null,
  error: null,
  updatedAt: Date.now(),
};

const globalKey = "__networkstudio_ova_job__";
function getJobRuntime(): InternalJobRuntime {
  const g = globalThis as unknown as Record<string, InternalJobRuntime | undefined>;
  if (!g[globalKey]) {
    g[globalKey] = {
      state: { ...DEFAULT_STATE, targetDir: getDefaultTargetDir() },
      controller: null,
      abortReason: null,
    };
  }
  return g[globalKey]!;
}

function getDefaultTargetDir(): string {
  return path.join(os.homedir(), "Downloads", "NetworkStudio-OVA");
}

function getLocalOvaDir(): string {
  if (process.env.NETWORKSTUDIO_OVA_DIR?.trim()) {
    return path.resolve(process.env.NETWORKSTUDIO_OVA_DIR.trim());
  }
  return path.join(process.cwd(), "public", "OVA-GNS3");
}

interface LocalOvaInfo {
  name: string;
  sizeBytes: number;
  sizeGb: number;
  mtimeIso: string;
}

function listLocalOvas(): LocalOvaInfo[] {
  const dir = getLocalOvaDir();
  if (!fs.existsSync(dir)) return [];
  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    const list: LocalOvaInfo[] = [];
    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.toLowerCase().endsWith(".ova")) continue;
      const fullPath = path.join(dir, entry.name);
      const stat = fs.statSync(fullPath);
      list.push({
        name: entry.name,
        sizeBytes: stat.size,
        sizeGb: Number((stat.size / 1024 ** 3).toFixed(2)),
        mtimeIso: stat.mtime.toISOString(),
      });
    }
    return list;
  } catch {
    return [];
  }
}

function resolveExistingAncestor(dirPath: string): string {
  let current = path.resolve(dirPath);
  while (!fs.existsSync(current)) {
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return current;
}

function getDiskSpaceInfo(targetDir: string): {
  freeBytes: number;
  freeGb: number;
  lowSpaceWarning: boolean;
} {
  try {
    const checkPath = resolveExistingAncestor(targetDir);
    const stat = fs.statfsSync(checkPath);
    const freeBytes = Number(stat.bavail) * Number(stat.bsize);
    const freeGb = Number((freeBytes / 1024 ** 3).toFixed(2));
    return {
      freeBytes,
      freeGb,
      lowSpaceWarning: freeGb < MIN_RECOMMENDED_FREE_GB,
    };
  } catch {
    return {
      freeBytes: 0,
      freeGb: 0,
      lowSpaceWarning: false,
    };
  }
}

function sanitizeFilename(raw: string | undefined): string {
  const base = path.basename((raw || "GNS3 VM.ova").trim()).replace(/[<>:"/\\|?*\x00-\x1f]/g, "_");
  if (!base) return "GNS3 VM.ova";
  return base.toLowerCase().endsWith(".ova") ? base : `${base}.ova`;
}

function parseFilenameFromDisposition(headerVal: string | null, fallbackUrl: string): string {
  if (headerVal) {
    const utfMatch = /filename\*=UTF-8''([^;\n]+)/i.exec(headerVal);
    if (utfMatch?.[1]) {
      try {
        return sanitizeFilename(decodeURIComponent(utfMatch[1]));
      } catch {
        return sanitizeFilename(utfMatch[1]);
      }
    }
    const asciiMatch = /filename="?([^";\n]+)"?/i.exec(headerVal);
    if (asciiMatch?.[1]) {
      return sanitizeFilename(asciiMatch[1]);
    }
  }
  try {
    const u = new URL(fallbackUrl);
    const seg = decodeURIComponent(path.basename(u.pathname));
    if (seg.toLowerCase().endsWith(".ova")) return sanitizeFilename(seg);
  } catch {
    // ignore URL parsing errors
  }
  return "GNS3 VM.ova";
}

function parseContentRangeTotal(contentRange: string | null): number {
  if (!contentRange) return 0;
  const m = /bytes\s+\d+-\d+\/(\d+)/i.exec(contentRange);
  return m?.[1] ? Number(m[1]) : 0;
}

export async function GET(req: NextRequest) {
  const action = req.nextUrl.searchParams.get("action") || "info";

  if (action === "progress") {
    return NextResponse.json({ ok: true, job: getJobRuntime().state });
  }

  if (action === "stream-local") {
    const ovas = listLocalOvas();
    if (ovas.length === 0) {
      return NextResponse.json(
        { ok: false, error: "No hay archivos .ova disponibles en public/OVA-GNS3/." },
        { status: 404 }
      );
    }
    const requested = req.nextUrl.searchParams.get("file");
    const targetInfo = requested
      ? ovas.find((o) => o.name === path.basename(requested))
      : ovas[0];
    if (!targetInfo) {
      return NextResponse.json(
        { ok: false, error: "Archivo .ova solicitado no encontrado." },
        { status: 404 }
      );
    }

    const localOvaDir = getLocalOvaDir();
    const fullPath = path.join(localOvaDir, targetInfo.name);
    if (!isPathInside(fullPath, localOvaDir)) {
      return NextResponse.json(
        { ok: false, error: "Ruta de archivo .ova inválida." },
        { status: 400 }
      );
    }
    const total = targetInfo.sizeBytes;
    const rangeHeader = req.headers.get("range");
    const safeDisposition = `attachment; filename="${targetInfo.name.replace(/"/g, "")}"`;

    if (rangeHeader) {
      const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
      if (!match) {
        return new NextResponse(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${total}` },
        });
      }
      let start = match[1] ? Number(match[1]) : 0;
      let end = match[2] ? Number(match[2]) : total - 1;
      if (!match[1] && match[2]) {
        const suffixLen = Number(match[2]);
        start = Math.max(0, total - suffixLen);
        end = total - 1;
      }
      if (Number.isNaN(start) || Number.isNaN(end) || start > end || end >= total) {
        return new NextResponse(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${total}` },
        });
      }

      const chunkSize = end - start + 1;
      const nodeStream = fs.createReadStream(fullPath, { start, end });
      const webStream = Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;

      return new NextResponse(webStream, {
        status: 206,
        headers: {
          "Content-Range": `bytes ${start}-${end}/${total}`,
          "Accept-Ranges": "bytes",
          "Content-Length": String(chunkSize),
          "Content-Type": "application/octet-stream",
          "Content-Disposition": safeDisposition,
        },
      });
    }

    const nodeStream = fs.createReadStream(fullPath);
    const webStream = Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;
    return new NextResponse(webStream, {
      status: 200,
      headers: {
        "Accept-Ranges": "bytes",
        "Content-Length": String(total),
        "Content-Type": "application/octet-stream",
        "Content-Disposition": safeDisposition,
      },
    });
  }

  // Default: action === "info"
  const cfg = getRuntimeConfig();
  const requestedDir = (req.nextUrl.searchParams.get("targetDir") || "").trim();
  if (requestedDir && !isAllowedOvaTargetDir(requestedDir)) {
    return NextResponse.json(
      { ok: false, error: "Directorio destino fuera de las ubicaciones permitidas." },
      { status: 400 }
    );
  }
  const targetDir = requestedDir ? path.resolve(requestedDir) : getDefaultTargetDir();
  const space = getDiskSpaceInfo(targetDir);
  const localOvas = listLocalOvas();

  return NextResponse.json({
    ok: true,
    ovaDownloadUrl: cfg.ovaDownloadUrl,
    defaultTargetDir: getDefaultTargetDir(),
    targetDir,
    minRecommendedFreeGb: MIN_RECOMMENDED_FREE_GB,
    ...space,
    localOvas,
    localStreamUrl:
      localOvas.length > 0
        ? `/api/ova?action=stream-local&file=${encodeURIComponent(localOvas[0].name)}`
        : null,
    job: getJobRuntime().state,
  });
}

async function runBackgroundDownload(
  resolvedUrl: string,
  targetDir: string,
  filename: string,
  initialResponse: Response,
  resumeOffset: number
): Promise<void> {
  const runtimeJob = getJobRuntime();
  const state = runtimeJob.state;
  const partPath = state.partPath;
  const finalPath = state.finalPath;

  const isAppend = initialResponse.status === 206 && resumeOffset > 0;
  const flags = isAppend ? "a" : "w";
  const fileStream = fs.createWriteStream(partPath, { flags });
  let streamError: Error | null = null;
  fileStream.on("error", (err) => {
    streamError = err;
    runtimeJob.controller?.abort();
  });
  const reader = initialResponse.body?.getReader();
  if (!reader) {
    fileStream.close();
    state.status = "error";
    state.error = "El servidor no devolvió un stream de descarga.";
    state.updatedAt = Date.now();
    return;
  }

  let downloaded = isAppend ? resumeOffset : 0;
  let lastTickTime = Date.now();
  let lastTickBytes = downloaded;

  try {
    while (true) {
      if (streamError) throw streamError;
      const { done, value } = await reader.read();
      if (done) break;
      if (value && value.byteLength > 0) {
        if (!fileStream.write(Buffer.from(value))) {
          await new Promise<void>((resolve, reject) => {
            const onDrain = () => {
              cleanup();
              resolve();
            };
            const onErr = (err: Error) => {
              cleanup();
              reject(err);
            };
            const cleanup = () => {
              fileStream.off("drain", onDrain);
              fileStream.off("error", onErr);
            };
            fileStream.once("drain", onDrain);
            fileStream.once("error", onErr);
          });
        }
        downloaded += value.byteLength;
        const now = Date.now();
        const elapsedMs = now - lastTickTime;
        if (elapsedMs >= 350) {
          const deltaBytes = downloaded - lastTickBytes;
          const bytesPerSec = deltaBytes / (elapsedMs / 1000);
          state.speedMbps = Number(((bytesPerSec * 8) / 1_000_000).toFixed(2));
          if (state.totalBytes > 0 && bytesPerSec > 0) {
            state.etaSeconds = Math.max(0, Math.round((state.totalBytes - downloaded) / bytesPerSec));
          }
          lastTickTime = now;
          lastTickBytes = downloaded;
        }
        state.downloadedBytes = downloaded;
        state.percent =
          state.totalBytes > 0
            ? Math.min(100, Number(((downloaded / state.totalBytes) * 100).toFixed(1)))
            : 0;
        state.updatedAt = Date.now();
      }
    }

    if (streamError) throw streamError;
    await new Promise<void>((resolve, reject) => {
      if (streamError) {
        reject(streamError);
        return;
      }
      fileStream.once("error", reject);
      fileStream.end(() => resolve());
    });

    if (fs.existsSync(finalPath)) {
      fs.unlinkSync(finalPath);
    }
    fs.renameSync(partPath, finalPath);

    state.downloadedBytes = downloaded;
    state.totalBytes = state.totalBytes || downloaded;
    state.percent = 100;
    state.speedMbps = 0;
    state.etaSeconds = 0;
    state.status = "completed";
    state.error = null;
    state.updatedAt = Date.now();
  } catch (err) {
    fileStream.close();
    const reason = runtimeJob.abortReason;
    if (reason === "pause") {
      state.status = "paused";
      state.speedMbps = 0;
      state.etaSeconds = null;
      state.error = null;
      state.updatedAt = Date.now();
    } else if (reason === "cancel") {
      try {
        if (fs.existsSync(partPath)) fs.unlinkSync(partPath);
      } catch {
        // ignore cleanup error
      }
      state.status = "cancelled";
      state.downloadedBytes = 0;
      state.percent = 0;
      state.speedMbps = 0;
      state.etaSeconds = null;
      state.error = null;
      state.updatedAt = Date.now();
    } else {
      state.status = "error";
      state.speedMbps = 0;
      state.etaSeconds = null;
      state.error = err instanceof Error ? err.message : "Error durante la descarga.";
      state.updatedAt = Date.now();
    }
  } finally {
    runtimeJob.controller = null;
    runtimeJob.abortReason = null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const parsedBody = await parseJsonBody<{
      action?: string;
      url?: string;
      targetDir?: string;
      filename?: string;
    }>(req);
    if (!parsedBody.ok) return parsedBody.response;
    const body = parsedBody.data;

    const action = body.action || "start_download";
    const runtimeJob = getJobRuntime();

    if (action === "pause_download") {
      if (runtimeJob.state.status === "downloading" && runtimeJob.controller) {
        runtimeJob.abortReason = "pause";
        runtimeJob.controller.abort();
      }
      return NextResponse.json({ ok: true, job: runtimeJob.state });
    }

    if (action === "cancel_download") {
      if (runtimeJob.controller) {
        runtimeJob.abortReason = "cancel";
        runtimeJob.controller.abort();
      } else {
        if (runtimeJob.state.partPath && fs.existsSync(runtimeJob.state.partPath)) {
          try {
            fs.unlinkSync(runtimeJob.state.partPath);
          } catch {
            // ignore
          }
        }
        runtimeJob.state.status = "cancelled";
        runtimeJob.state.downloadedBytes = 0;
        runtimeJob.state.percent = 0;
        runtimeJob.state.updatedAt = Date.now();
      }
      return NextResponse.json({ ok: true, job: runtimeJob.state });
    }

    if (runtimeJob.state.status === "downloading") {
      return NextResponse.json(
        { ok: false, error: "Ya hay una descarga de OVA en progreso.", job: runtimeJob.state },
        { status: 409 }
      );
    }

    const cfg = getRuntimeConfig();
    const rawUrl = (body.url || cfg.ovaDownloadUrl || "").trim();
    if (!rawUrl) {
      return NextResponse.json(
        { ok: false, error: "No hay URL configurada para descargar la OVA." },
        { status: 400 }
      );
    }

    const resolvedUrl = rawUrl.startsWith("/")
      ? `${req.nextUrl.origin}${rawUrl}`
      : rawUrl;

    if (!isSafeHttpUrl(resolvedUrl)) {
      return NextResponse.json(
        { ok: false, error: "La URL proporcionada para la OVA no es válida o está bloqueada." },
        { status: 400 }
      );
    }

    try {
      const parsed = new URL(resolvedUrl);
      const host = parsed.hostname.toLowerCase();
      const isCloudPortal =
        host === "1drv.ms" ||
        host.endsWith(".1drv.ms") ||
        host === "onedrive.live.com" ||
        host.endsWith(".sharepoint.com") ||
        host === "drive.google.com" ||
        host === "mega.nz";
      if (isCloudPortal) {
        return NextResponse.json({
          ok: true,
          requiresInteractiveBrowser: true,
          url: resolvedUrl,
          message:
            "El enlace apunta a un portal web interactivo (OneDrive/SharePoint). Descárgalo desde el navegador integrado o ábrelo en tu navegador.",
        });
      }
    } catch {
      return NextResponse.json(
        { ok: false, error: "La URL proporcionada para la OVA no es válida." },
        { status: 400 }
      );
    }

    const requestedTargetDir = (body.targetDir || "").trim();
    if (requestedTargetDir && !isAllowedOvaTargetDir(requestedTargetDir)) {
      return NextResponse.json(
        { ok: false, error: "Directorio destino fuera de las ubicaciones permitidas." },
        { status: 400 }
      );
    }
    const targetDir = requestedTargetDir ? path.resolve(requestedTargetDir) : getDefaultTargetDir();
    fs.mkdirSync(targetDir, { recursive: true });

    const space = getDiskSpaceInfo(targetDir);
    if (space.freeBytes > 0 && space.freeBytes < 1024 ** 3) {
      return NextResponse.json(
        {
          ok: false,
          error: `Espacio libre insuficiente en ${targetDir} (${space.freeGb} GB libres).`,
        },
        { status: 400 }
      );
    }

    const initialName = sanitizeFilename(body.filename || parseFilenameFromDisposition(null, resolvedUrl));
    const provisionalPart = path.join(targetDir, `${initialName}.part`);
    const resumeOffset =
      action === "resume_download" && fs.existsSync(provisionalPart)
        ? fs.statSync(provisionalPart).size
        : fs.existsSync(provisionalPart) && runtimeJob.state.status === "paused"
          ? fs.statSync(provisionalPart).size
          : 0;

    const controller = new AbortController();
    runtimeJob.controller = controller;
    runtimeJob.abortReason = null;

    const headers: Record<string, string> = {};
    if (resumeOffset > 0) {
      headers["Range"] = `bytes=${resumeOffset}-`;
    }

    const MAX_REDIRECTS = 5;
    let currentUrl = resolvedUrl;
    let res: Response | null = null;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      if (!isSafeHttpUrl(currentUrl)) {
        runtimeJob.controller = null;
        return NextResponse.json(
          { ok: false, error: "Redirección bloqueada hacia destino no permitido." },
          { status: 400 }
        );
      }
      res = await fetch(currentUrl, {
        method: "GET",
        headers,
        redirect: "manual",
        signal: controller.signal,
      });
      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get("location");
        try {
          await res.body?.cancel();
        } catch {}
        if (!location) break;
        currentUrl = new URL(location, currentUrl).toString();
        if (hop === MAX_REDIRECTS) {
          runtimeJob.controller = null;
          return NextResponse.json(
            { ok: false, error: "Demasiadas redirecciones al descargar la OVA." },
            { status: 502 }
          );
        }
        continue;
      }
      break;
    }
    if (!res) {
      runtimeJob.controller = null;
      return NextResponse.json({ ok: false, error: "No se obtuvo respuesta del servidor." }, { status: 502 });
    }

    const contentType = (res.headers.get("content-type") || "").toLowerCase();
    if (contentType.includes("text/html")) {
      try {
        await res.body?.cancel();
      } catch {
        // ignore
      }
      runtimeJob.controller = null;
      return NextResponse.json({
        ok: true,
        requiresInteractiveBrowser: true,
        url: resolvedUrl,
        message:
          "El enlace apunta a un portal web interactivo (OneDrive/SharePoint). Descárgalo desde el navegador integrado o ábrelo en tu navegador.",
      });
    }

    if (!res.ok) {
      runtimeJob.controller = null;
      return NextResponse.json(
        {
          ok: false,
          error: `El servidor respondió HTTP ${res.status} al intentar descargar la OVA.`,
        },
        { status: 502 }
      );
    }

    const finalFilename = body.filename
      ? sanitizeFilename(body.filename)
      : parseFilenameFromDisposition(res.headers.get("content-disposition"), resolvedUrl);
    const contentLen = Number(res.headers.get("content-length") || "0");
    const totalBytes =
      res.status === 206
        ? parseContentRangeTotal(res.headers.get("content-range")) || resumeOffset + contentLen
        : contentLen;

    if (totalBytes > 0 && space.freeBytes > 0 && space.freeBytes < totalBytes - resumeOffset) {
      try {
        await res.body?.cancel();
      } catch {
        // ignore
      }
      runtimeJob.controller = null;
      return NextResponse.json(
        {
          ok: false,
          error: `Espacio insuficiente: la OVA requiere ${(totalBytes / 1024 ** 3).toFixed(2)} GB y solo hay ${space.freeGb} GB libres.`,
        },
        { status: 400 }
      );
    }

    const partPath = path.join(targetDir, `${finalFilename}.part`);
    const finalPath = path.join(targetDir, finalFilename);

    runtimeJob.state = {
      status: "downloading",
      url: resolvedUrl,
      filename: finalFilename,
      targetDir,
      partPath,
      finalPath,
      downloadedBytes: res.status === 206 ? resumeOffset : 0,
      totalBytes,
      percent: 0,
      speedMbps: 0,
      etaSeconds: null,
      error: null,
      updatedAt: Date.now(),
    };

    void runBackgroundDownload(
      resolvedUrl,
      targetDir,
      finalFilename,
      res,
      res.status === 206 ? resumeOffset : 0
    );

    return NextResponse.json({
      ok: true,
      requiresInteractiveBrowser: false,
      job: runtimeJob.state,
    });
  } catch (err) {
    const runtimeJob = getJobRuntime();
    runtimeJob.controller = null;
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Error iniciando descarga." },
      { status: 500 }
    );
  }
}

import path from "node:path";
import { NextResponse } from "next/server";

const GNS3_ID_RE = /^[a-zA-Z0-9._:-]{1,128}$/;

export const ALLOWED_IMAGE_EXTENSIONS = new Set([
  ".qcow2",
  ".img",
  ".vmdk",
  ".iso",
  ".bin",
  ".image",
]);

/**
 * Parses a JSON request body safely, returning either the parsed object
 * or a standardized 400 Bad Request response.
 */
export async function parseJsonBody<T = Record<string, any>>(
  req: Request
): Promise<{ ok: true; data: T } | { ok: false; response: NextResponse }> {
  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "JSON object body is required" },
          { status: 400 }
        ),
      };
    }
    return { ok: true, data: parsed as T };
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: "Invalid JSON body" }, { status: 400 }),
    };
  }
}

/**
 * Validates GNS3 identifiers (projectId, nodeId, linkId, drawingId, snapshotId,
 * templateId, computeId) as safe single path segments without traversal.
 * Supports UUIDs as well as "local" computeId and short template IDs ("t1", "t2").
 */
export function isValidGns3Id(id: unknown): id is string {
  if (typeof id !== "string") return false;
  const trimmed = id.trim();
  if (!trimmed || trimmed.includes("..")) return false;
  return GNS3_ID_RE.test(trimmed);
}

/**
 * Sanitizes an uploaded emulator image filename and verifies it uses an allowed
 * disk/image extension (.qcow2, .img, .vmdk, .iso, .bin, .image).
 */
export function sanitizeUploadFilename(
  rawName: unknown,
  allowedExtensions: Set<string> = ALLOWED_IMAGE_EXTENSIONS
): { ok: true; filename: string } | { ok: false; error: string } {
  if (typeof rawName !== "string" || !rawName.trim()) {
    return { ok: false, error: "Nombre de archivo inválido o vacío." };
  }
  const base = path
    .basename(rawName.trim())
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, "_");
  if (!base || base === "." || base === ".." || base.includes("..")) {
    return { ok: false, error: "Nombre de archivo inválido." };
  }
  const ext = path.extname(base).toLowerCase();
  if (!allowedExtensions.has(ext)) {
    return {
      ok: false,
      error: `Extensión de imagen no permitida (${ext || "sin extensión"}). Permitidas: ${Array.from(allowedExtensions).join(", ")}`,
    };
  }
  return { ok: true, filename: base };
}

/** Checks that a value is a finite non-negative integer within an optional ceiling. */
export function isFiniteNonNegInt(
  val: unknown,
  max = Number.MAX_SAFE_INTEGER
): val is number {
  return (
    typeof val === "number" &&
    Number.isInteger(val) &&
    Number.isFinite(val) &&
    val >= 0 &&
    val <= max
  );
}

import os from "node:os";
import path from "node:path";

const SAFE_SLUG_RE = /^[a-zA-Z0-9._-]+$/;
const GITHUB_REPO_RE = /^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/;
const CSS_COLOR_RE =
  /^(?:none|transparent|#[0-9a-fA-F]{3,8}|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\))$/;

/** Validates a filesystem slug (rejects empty strings, path separators, and '..'). */
export function isSafeSlug(slug: string): boolean {
  if (typeof slug !== "string" || !slug || slug.includes("..")) return false;
  return SAFE_SLUG_RE.test(slug);
}

/** Validates an `owner/repo` GitHub repository slug. */
export function isValidGithubRepo(repo: string): boolean {
  if (typeof repo !== "string") return false;
  const trimmed = repo.trim();
  if (!trimmed || trimmed.includes("..")) return false;
  return GITHUB_REPO_RE.test(trimmed);
}

/** Strips CR/LF characters so `.env.local` serialization cannot inject extra lines. */
export function stripEnvNewlines(val: string): string {
  return String(val ?? "").replace(/[\r\n]+/g, "");
}

/** Validates hex/rgb/rgba/none color strings for SVG attributes. */
export function sanitizeSvgColor(raw: unknown, fallback: string): string {
  if (typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  return CSS_COLOR_RE.test(trimmed) ? trimmed : fallback;
}

const BLOCKED_METADATA_HOSTS = new Set([
  "169.254.169.254",
  "169.254.170.2",
  "metadata.google.internal",
  "metadata.goog",
  "100.100.100.200",
]);

/** Checks that a URL uses http(s) and does not point to cloud metadata endpoints. */
export function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    if (!host || BLOCKED_METADATA_HOSTS.has(host)) return false;
    return true;
  } catch {
    return false;
  }
}

/** Compares two URL origins safely. */
export function isSameOriginUrl(urlA: string, urlB: string): boolean {
  try {
    return new URL(urlA).origin === new URL(urlB).origin;
  } catch {
    return false;
  }
}

function isPathInside(candidate: string, baseDir: string): boolean {
  const rel = path.relative(path.resolve(baseDir), path.resolve(candidate));
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

/** Restricts OVA download destinations to user home, workspace, or configured data/OVA dirs. */
export function isAllowedOvaTargetDir(dirPath: string): boolean {
  if (typeof dirPath !== "string" || !dirPath.trim()) return false;
  const resolved = path.resolve(dirPath.trim());
  const allowedRoots = [os.homedir(), process.cwd()];
  if (process.env.NETWORKSTUDIO_DATA_DIR?.trim()) {
    allowedRoots.push(process.env.NETWORKSTUDIO_DATA_DIR.trim());
  }
  if (process.env.NETWORKSTUDIO_OVA_DIR?.trim()) {
    allowedRoots.push(process.env.NETWORKSTUDIO_OVA_DIR.trim());
  }
  return allowedRoots.some((root) => isPathInside(resolved, root));
}

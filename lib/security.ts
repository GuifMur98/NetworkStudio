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
  "0.0.0.0",
]);

function isBlockedIpv4(ipv4: string): boolean {
  if (BLOCKED_METADATA_HOSTS.has(ipv4)) return true;
  if (/^169\.254\.\d{1,3}\.\d{1,3}$/.test(ipv4)) return true;
  return false;
}

function parseIpv6Hextets(bareIpv6: string): number[] | null {
  const clean = bareIpv6.toLowerCase().split("%")[0];
  if (!clean) return null;

  const doubleColonParts = clean.split("::");
  if (doubleColonParts.length > 2) return null;

  const parseSide = (side: string): number[] | null => {
    if (!side) return [];
    const tokens = side.split(":");
    const out: number[] = [];
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (!tok) return null;
      if (tok.includes(".")) {
        if (i !== tokens.length - 1) return null;
        const octets = tok.split(".");
        if (octets.length !== 4) return null;
        const nums = octets.map((o) => (/^\d{1,3}$/.test(o) ? Number(o) : -1));
        if (nums.some((n) => n < 0 || n > 255)) return null;
        out.push((nums[0] << 8) | nums[1], (nums[2] << 8) | nums[3]);
      } else {
        if (!/^[0-9a-f]{1,4}$/.test(tok)) return null;
        out.push(parseInt(tok, 16));
      }
    }
    return out;
  };

  if (doubleColonParts.length === 1) {
    const hextets = parseSide(doubleColonParts[0]);
    return hextets && hextets.length === 8 ? hextets : null;
  }

  const left = parseSide(doubleColonParts[0]);
  const right = parseSide(doubleColonParts[1]);
  if (!left || !right) return null;
  const missing = 8 - (left.length + right.length);
  if (missing < 1) return null;
  return [...left, ...new Array(missing).fill(0), ...right];
}

function hextetsToIpv4(hi: number, lo: number): string {
  return `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
}

function extractIpv6EmbeddedIpv4(bareIpv6: string): string | null {
  const hextets = parseIpv6Hextets(bareIpv6);
  if (!hextets) return null;
  const isAllZeroPrefix =
    hextets[0] === 0 &&
    hextets[1] === 0 &&
    hextets[2] === 0 &&
    hextets[3] === 0 &&
    hextets[4] === 0;
  if (!isAllZeroPrefix) return null;
  // Both IPv4-mapped (::ffff:w.x.y.z) and IPv4-compatible (::w.x.y.z)
  if (hextets[5] === 0xffff || hextets[5] === 0) {
    return hextetsToIpv4(hextets[6], hextets[7]);
  }
  return null;
}

function isBlockedIpv6(bareIpv6: string): boolean {
  const hextets = parseIpv6Hextets(bareIpv6);
  if (!hextets) {
    const lower = bareIpv6.toLowerCase().split("%")[0];
    if (!lower || lower === "::") return true;
    return /^fe[89ab][0-9a-f](?::|$)/.test(lower);
  }

  // Wildcard ::
  if (hextets.every((h) => h === 0)) return true;

  // Link-local fe80::/10 (fe80..febf)
  if ((hextets[0] & 0xffc0) === 0xfe80) return true;

  // IPv4-mapped (::ffff:...) and IPv4-compatible (::...)
  const embeddedV4 = extractIpv6EmbeddedIpv4(bareIpv6);
  if (embeddedV4 && isBlockedIpv4(embeddedV4)) return true;
  return false;
}

/**
 * Checks that a URL uses http(s) and does not point to cloud metadata endpoints,
 * link-local IPv4/IPv6, or wildcard 0.0.0.0 / [::], while preserving RFC1918 & localhost
 * for local GNS3 and Ollama instances.
 */
export function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase().replace(/\.+$/, "");
    if (!host) return false;
    if (host.startsWith("[") && host.endsWith("]")) {
      return !isBlockedIpv6(host.slice(1, -1));
    }
    if (isBlockedIpv4(host)) return false;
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

export function isPathInside(candidate: string, baseDir: string): boolean {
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

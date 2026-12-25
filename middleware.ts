import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const MUTATING_METHODS = new Set(["POST", "PUT", "DELETE", "PATCH"]);

function normalizeLoopbackHost(hostHeader: string): string {
  return hostHeader
    .trim()
    .toLowerCase()
    .replace(/^(?:127\.0\.0\.1|\[::1\]|::1)(?=:|$)/, "localhost");
}

function buildCspHeader(nonce: string, isDev: boolean): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "frame-src 'self' http: https:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
  ].join("; ");
}

export function middleware(req: NextRequest) {
  if (req.nextUrl.pathname.startsWith("/api/") && MUTATING_METHODS.has(req.method)) {
    const secFetchSite = req.headers.get("sec-fetch-site");
    if (secFetchSite === "cross-site") {
      return NextResponse.json(
        { error: "Cross-site API mutations are blocked." },
        { status: 403 }
      );
    }

    const origin = req.headers.get("origin");
    const referer = req.headers.get("referer");
    const host = req.headers.get("host");

    if (origin && host) {
      try {
        const originHost = normalizeLoopbackHost(new URL(origin).host);
        const reqHost = normalizeLoopbackHost(host);
        if (originHost !== reqHost) {
          return NextResponse.json(
            { error: "Origin mismatch on API mutation." },
            { status: 403 }
          );
        }
      } catch {
        return NextResponse.json({ error: "Invalid Origin header." }, { status: 403 });
      }
    } else if (!origin && referer && host) {
      try {
        const refererHost = normalizeLoopbackHost(new URL(referer).host);
        const reqHost = normalizeLoopbackHost(host);
        if (refererHost !== reqHost) {
          return NextResponse.json(
            { error: "Referer mismatch on API mutation." },
            { status: 403 }
          );
        }
      } catch {
        return NextResponse.json({ error: "Invalid Referer header." }, { status: 403 });
      }
    }
  }

  const nonce = btoa(crypto.randomUUID());
  const isDev = process.env.NODE_ENV === "development";
  const cspHeader = buildCspHeader(nonce, isDev);

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", cspHeader);

  const res = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
  res.headers.set("Content-Security-Policy", cspHeader);
  res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("X-Frame-Options", "SAMEORIGIN");
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

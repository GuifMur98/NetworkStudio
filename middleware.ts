import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const MUTATING_METHODS = new Set(["POST", "PUT", "DELETE", "PATCH"]);

function normalizeLoopbackHost(hostHeader: string): string {
  return hostHeader.trim().toLowerCase().replace(/^127\.0\.0\.1(?=:|$)/, "localhost");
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
    }
  }

  const res = NextResponse.next();
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "same-origin");
  res.headers.set("X-Frame-Options", "SAMEORIGIN");
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

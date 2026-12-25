import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

export default function nextConfig(phase: string): NextConfig {
  const isStandalone = process.env.NEXT_STANDALONE === "1";
  return {
    poweredByHeader: false,
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
    ...(isStandalone ? { output: "standalone" as const } : {}),
    devIndicators: false,
    serverExternalPackages: ["better-sqlite3", "gray-matter"],
    experimental: {
      optimizePackageImports: ["lucide-react"],
    },
  };
}

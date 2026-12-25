import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function readVersion(): string {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), "package.json"), "utf8"));
    return pkg.version || "1.2.0";
  } catch {
    return "1.2.0";
  }
}

export async function GET() {
  const mem = process.memoryUsage();
  return NextResponse.json({
    appName: "NetworkStudio",
    version: readVersion(),
    packaged: process.env.NETWORKSTUDIO_PACKAGED === "1",
    hiddenBackgroundProcesses: false,
    serverProcess: {
      pid: process.pid,
      ppid: process.ppid,
      title: process.title || "NetworkStudio-Server",
      executableName: path.basename(process.execPath),
      execPath: process.execPath,
      port: Number(process.env.PORT || 3000),
      hostname: process.env.HOSTNAME || "127.0.0.1",
      nodeVersion: process.version,
      platform: process.platform,
      arch: process.arch,
      uptimeSeconds: Math.round(process.uptime()),
      memoryRssMb: Number((mem.rss / (1024 * 1024)).toFixed(1)),
      heapUsedMb: Number((mem.heapUsed / (1024 * 1024)).toFixed(1)),
      cwd: process.cwd(),
    },
  });
}

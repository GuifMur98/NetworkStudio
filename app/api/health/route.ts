import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    ok: true,
    packaged: process.env.NETWORKSTUDIO_PACKAGED === "1",
    uptimeSeconds: Math.round(process.uptime()),
  });
}

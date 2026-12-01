import { NextResponse } from "next/server";
import { GNS3Client, getGNS3Client } from "@/lib/gns3-client";
import { getRuntimeConfig } from "@/lib/settings";
import { provisionAndVerifyGns3Templates } from "@/lib/gns3-templates";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const out = await provisionAndVerifyGns3Templates(getGNS3Client(), false);
    return NextResponse.json(out);
  } catch (err: any) {
    return NextResponse.json({ online: false, results: [], error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    let client = getGNS3Client();

    if (body.gns3Host) {
      const current = getRuntimeConfig();
      const rawHost = String(body.gns3Host).trim();
      const testHost =
        rawHost.startsWith("http://") || rawHost.startsWith("https://")
          ? rawHost
          : `http://${rawHost}`;
      const testUser =
        typeof body.gns3User === "string" ? body.gns3User.trim() : current.gns3User;
      const testPass =
        typeof body.gns3Pass === "string" && body.gns3Pass.length > 0
          ? body.gns3Pass
          : current.gns3Pass;
      client = new GNS3Client(testHost, testUser, testPass);
    }

    const out = await provisionAndVerifyGns3Templates(client, body.applyRepairs !== false);
    return NextResponse.json(out);
  } catch (err: any) {
    return NextResponse.json({ online: false, results: [], error: err.message }, { status: 500 });
  }
}

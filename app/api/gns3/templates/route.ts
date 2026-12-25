import { NextResponse } from "next/server";
import { GNS3Client, getGNS3Client } from "@/lib/gns3-client";
import { isSafeHttpUrl, isSameOriginUrl } from "@/lib/security";
import { getRuntimeConfig, normalizeHostUrl } from "@/lib/settings";
import { provisionAndVerifyGns3Templates } from "@/lib/gns3-templates";
import { parseJsonBody } from "@/lib/api-validation";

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
    const rawText = await req.text();
    let body: Record<string, any> = {};
    if (rawText.trim()) {
      const parsed = await parseJsonBody<Record<string, any>>(
        new Request(req.url, { method: "POST", body: rawText, headers: req.headers })
      );
      if (!parsed.ok) return parsed.response;
      body = parsed.data;
    }
    let client = getGNS3Client();

    if (body.gns3Host) {
      const current = getRuntimeConfig();
      const testHost = normalizeHostUrl(String(body.gns3Host));
      if (!isSafeHttpUrl(testHost)) {
        return NextResponse.json({ online: false, results: [], error: "URL de GNS3 inválida" }, { status: 400 });
      }
      const testUser =
        typeof body.gns3User === "string" ? body.gns3User.trim() : current.gns3User;
      const sameTargetOrigin = isSameOriginUrl(testHost, current.gns3Host);
      const testPass =
        typeof body.gns3Pass === "string" && body.gns3Pass.length > 0
          ? body.gns3Pass
          : sameTargetOrigin
          ? current.gns3Pass
          : "";
      client = new GNS3Client(testHost, testUser, testPass);
    }

    const out = await provisionAndVerifyGns3Templates(client, body.applyRepairs !== false);
    return NextResponse.json(out);
  } catch (err: any) {
    return NextResponse.json({ online: false, results: [], error: err.message }, { status: 500 });
  }
}

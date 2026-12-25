import { NextResponse } from "next/server";
import { getGNS3Client } from "@/lib/gns3-client";
import { parsePcapBuffer } from "@/lib/pcap-parser";
import { isValidGns3Id, parseJsonBody } from "@/lib/api-validation";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get("projectId");
    const linkId = searchParams.get("linkId");
    const mode = searchParams.get("mode") || "inspect";

    if (!isValidGns3Id(projectId) || !isValidGns3Id(linkId)) {
      return NextResponse.json({ error: "projectId y linkId válidos requeridos" }, { status: 400 });
    }

    const client = getGNS3Client();
    const buf = await client.downloadLinkPcap(projectId, linkId);

    if (mode === "download") {
      return new Response(new Uint8Array(buf), {
        headers: {
          "Content-Type": "application/vnd.tcpdump.pcap",
          "Content-Disposition": `attachment; filename="networkstudio_${linkId.slice(0, 8)}.pcap"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const packets = parsePcapBuffer(buf, 250);
    return NextResponse.json({
      projectId,
      linkId,
      sizeBytes: buf.length,
      packetCount: packets.length,
      packets,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Error leyendo captura PCAP" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const parsed = await parseJsonBody<Record<string, any>>(req);
    if (!parsed.ok) return parsed.response;
    const { projectId, linkId, action = "start", captureFileName } = parsed.data;

    if (!isValidGns3Id(projectId) || !isValidGns3Id(linkId)) {
      return NextResponse.json({ error: "projectId y linkId válidos requeridos" }, { status: 400 });
    }

    const client = getGNS3Client();

    if (action === "start") {
      try {
        const link = await client.startLinkCapture(projectId, linkId, captureFileName);
        return NextResponse.json({ success: true, capturing: true, link });
      } catch (err: any) {
        if (String(err?.message).includes("already active") || String(err?.message).includes("409")) {
          return NextResponse.json({ success: true, capturing: true, alreadyActive: true });
        }
        throw err;
      }
    }

    if (action === "stop") {
      try {
        const link = await client.stopLinkCapture(projectId, linkId);
        return NextResponse.json({ success: true, capturing: false, link });
      } catch (err: any) {
        if (String(err?.message).includes("not active") || String(err?.message).includes("409")) {
          return NextResponse.json({ success: true, capturing: false, alreadyStopped: true });
        }
        throw err;
      }
    }

    return NextResponse.json({ error: "Acción inválida" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Error controlando captura Wireshark" },
      { status: 500 }
    );
  }
}

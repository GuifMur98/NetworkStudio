import { NextResponse } from "next/server";
import { getGNS3Client } from "@/lib/gns3-client";
import { getGns3HostMeta } from "@/lib/settings";
import { isValidGns3Id, parseJsonBody } from "@/lib/api-validation";

export const dynamic = "force-dynamic";

function getHostMeta() {
  return getGns3HostMeta();
}

export async function POST(req: Request) {
  try {
    const parsed = await parseJsonBody<Record<string, any>>(req);
    if (!parsed.ok) return parsed.response;
    const { projectId, nodeId, action } = parsed.data;

    if (!isValidGns3Id(projectId) || !isValidGns3Id(nodeId) || typeof action !== "string" || !action) {
      return NextResponse.json(
        { error: "projectId, nodeId válidos y action son requeridos" },
        { status: 400 }
      );
    }

    const client = getGNS3Client();

    if (action === "start") {
      await client.startNode(projectId, nodeId);
    } else if (action === "stop") {
      await client.stopNode(projectId, nodeId);
    } else if (action === "reload") {
      await client.reloadNode(projectId, nodeId);
    } else if (action === "suspend") {
      await client.suspendNode(projectId, nodeId);
    } else {
      return NextResponse.json({ error: `Acción inválida: ${action}` }, { status: 400 });
    }

    const updated = await client.getNode(projectId, nodeId);
    const { baseUrl, hostname } = getHostMeta();

    return NextResponse.json({
      success: true,
      node: {
        nodeId: updated.node_id,
        name: updated.name,
        status: updated.status,
        nodeType: updated.node_type,
        consolePort: updated.console,
        telnetUrl: updated.console ? `telnet://${hostname}:${updated.console}` : null,
        webUrl: `${baseUrl}/static/web-ui/server/1/project/${projectId}`,
        webConsoleUrl: `${baseUrl}/static/web-ui/server/1/project/${projectId}/nodes/${updated.node_id}`,
      },
    });
  } catch (err: any) {
    console.error("GNS3 node action error:", err);
    return NextResponse.json(
      { error: err.message || "Error al ejecutar acción sobre el nodo" },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { getGNS3Client } from "@/lib/gns3-client";
import { hasLinkPortConflict } from "@/lib/gns3-catalog";

export const dynamic = "force-dynamic";

function escapeXml(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildTextNoteSvg(text: string): string {
  const safe = escapeXml(text.slice(0, 80) || "Nota");
  const w = Math.max(120, Math.min(420, safe.length * 8 + 24));
  return `<svg width="${w}" height="32"><rect width="${w}" height="32" rx="6" fill="#0f172a" fill-opacity="0.88" stroke="#38f0c8" stroke-opacity="0.45" stroke-width="1"/><text x="12" y="20" fill="#e2e8f0" font-family="monospace" font-size="12" font-weight="bold">${safe}</text></svg>`;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, projectId } = body;

    if (!projectId || !action) {
      return NextResponse.json({ error: "projectId y action son requeridos" }, { status: 400 });
    }

    const client = getGNS3Client();

    if (action === "add_node") {
      const { templateId, name, x = 0, y = 0 } = body;
      if (!templateId) {
        return NextResponse.json({ error: "templateId requerido" }, { status: 400 });
      }
      const existingNodes = await client.getProjectNodes(projectId);
      const templates = await client.getTemplates();
      const tpl = templates.find((t) => t.template_id === templateId);

      let nodeName = typeof name === "string" ? name.trim() : "";
      if (!nodeName) {
        const rawPrefix = (tpl?.name || "NODE").replace(/[^a-zA-Z0-9_-]+/g, "");
        let n = 1;
        while (existingNodes.some((d) => d.name.toLowerCase() === `${rawPrefix}-${n}`.toLowerCase())) {
          n++;
        }
        nodeName = `${rawPrefix}-${n}`;
      }

      const created = await client.createNode(
        projectId,
        nodeName,
        templateId,
        Math.round(Number(x) || 0),
        Math.round(Number(y) || 0)
      );
      return NextResponse.json({ success: true, node: created });
    }

    if (action === "update_node") {
      const { nodeId, x, y, name, properties, consoleType, consoleAutoStart, customAdapters } = body;
      if (!nodeId) {
        return NextResponse.json({ error: "nodeId requerido" }, { status: 400 });
      }
      const payload: Record<string, any> = {};
      if (typeof x === "number" && Number.isFinite(x)) payload.x = Math.round(x);
      if (typeof y === "number" && Number.isFinite(y)) payload.y = Math.round(y);
      if (typeof name === "string" && name.trim()) payload.name = name.trim();
      if (typeof consoleType === "string" && consoleType.trim()) payload.console_type = consoleType.trim();
      if (typeof consoleAutoStart === "boolean") payload.console_auto_start = consoleAutoStart;
      if (Array.isArray(customAdapters)) payload.custom_adapters = customAdapters;
      if (properties && typeof properties === "object") payload.properties = properties;

      const updated = await client.updateNode(projectId, nodeId, payload);
      return NextResponse.json({ success: true, node: updated });
    }

    if (action === "delete_node") {
      const { nodeId } = body;
      if (!nodeId) {
        return NextResponse.json({ error: "nodeId requerido" }, { status: 400 });
      }
      await client.deleteNode(projectId, nodeId);
      return NextResponse.json({ success: true });
    }

    if (action === "add_link") {
      const { nodeAId, adapterA = 0, portA = 0, nodeBId, adapterB = 0, portB = 0 } = body;
      if (!nodeAId || !nodeBId) {
        return NextResponse.json({ error: "nodeAId y nodeBId son requeridos" }, { status: 400 });
      }
      const currentLinks = await client.getProjectLinks(projectId);
      const conflict = hasLinkPortConflict(
        currentLinks,
        nodeAId,
        Number(adapterA),
        Number(portA),
        nodeBId,
        Number(adapterB),
        Number(portB)
      );
      if (conflict) {
        return NextResponse.json({ error: conflict }, { status: 409 });
      }

      const created = await client.createLink(
        projectId,
        nodeAId,
        Number(adapterA),
        Number(portA),
        nodeBId,
        Number(adapterB),
        Number(portB)
      );
      return NextResponse.json({ success: true, link: created });
    }

    if (action === "delete_link") {
      const { linkId } = body;
      if (!linkId) {
        return NextResponse.json({ error: "linkId requerido" }, { status: 400 });
      }
      await client.deleteLink(projectId, linkId);
      return NextResponse.json({ success: true });
    }

    if (action === "add_drawing") {
      const { text = "Nota", x = 0, y = 0 } = body;
      const drawing = await client.createDrawing(
        projectId,
        buildTextNoteSvg(String(text)),
        Math.round(Number(x) || 0),
        Math.round(Number(y) || 0)
      );
      return NextResponse.json({ success: true, drawing });
    }

    if (action === "update_drawing") {
      const { drawingId, text, x, y } = body;
      if (!drawingId) {
        return NextResponse.json({ error: "drawingId requerido" }, { status: 400 });
      }
      const payload: Record<string, any> = {};
      if (typeof x === "number") payload.x = Math.round(x);
      if (typeof y === "number") payload.y = Math.round(y);
      if (typeof text === "string") payload.svg = buildTextNoteSvg(text);
      const updated = await client.updateDrawing(projectId, drawingId, payload);
      return NextResponse.json({ success: true, drawing: updated });
    }

    if (action === "delete_drawing") {
      const { drawingId } = body;
      if (!drawingId) {
        return NextResponse.json({ error: "drawingId requerido" }, { status: 400 });
      }
      await client.deleteDrawing(projectId, drawingId);
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: `Acción desconocida: ${action}` }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Error operando Studio GNS3" }, { status: 500 });
  }
}

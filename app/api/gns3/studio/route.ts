import { NextResponse } from "next/server";
import { getGNS3Client } from "@/lib/gns3-client";
import { hasLinkPortConflict } from "@/lib/gns3-catalog";
import { sanitizeSvgColor } from "@/lib/security";
import { getGns3HostMeta } from "@/lib/settings";
import { getBackupCommandForTemplate, runDeviceCommandsTelnet } from "@/lib/gns3-telnet";
import { isFiniteNonNegInt, isValidGns3Id, parseJsonBody } from "@/lib/api-validation";

export const dynamic = "force-dynamic";

function escapeXml(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildDrawingSvg(params: {
  kind?: "note" | "rect" | "ellipse" | "line";
  text?: string;
  width?: number;
  height?: number;
  fill?: string;
  stroke?: string;
}): string {
  const kind = params.kind || "note";
  const text = escapeXml(String(params.text || "").slice(0, 120));
  const fill = sanitizeSvgColor(params.fill, kind === "note" ? "#0f172a" : "#0ea5e918");
  const stroke = sanitizeSvgColor(params.stroke, "#38f0c8");

  if (kind === "rect") {
    const w = Math.max(60, Math.min(900, Math.round(Number(params.width) || 220)));
    const h = Math.max(40, Math.min(700, Math.round(Number(params.height) || 130)));
    const txt = text
      ? `<text x="12" y="22" fill="#e2e8f0" font-family="sans-serif" font-size="13" font-weight="bold">${text}</text>`
      : "";
    return `<svg width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-dasharray="6 4"/>${txt}</svg>`;
  }

  if (kind === "ellipse") {
    const w = Math.max(60, Math.min(900, Math.round(Number(params.width) || 220)));
    const h = Math.max(40, Math.min(700, Math.round(Number(params.height) || 130)));
    const txt = text
      ? `<text x="${Math.round(w / 2)}" y="${Math.round(h / 2) + 4}" text-anchor="middle" fill="#e2e8f0" font-family="sans-serif" font-size="13" font-weight="bold">${text}</text>`
      : "";
    return `<svg width="${w}" height="${h}"><ellipse cx="${Math.round(w / 2)}" cy="${Math.round(h / 2)}" rx="${Math.round(w / 2) - 2}" ry="${Math.round(h / 2) - 2}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>${txt}</svg>`;
  }

  if (kind === "line") {
    const w = Math.max(40, Math.min(900, Math.round(Number(params.width) || 200)));
    return `<svg width="${w}" height="16"><line x1="2" y1="8" x2="${w - 2}" y2="8" stroke="${stroke}" stroke-width="2.5"/></svg>`;
  }

  const safe = text || "Nota";
  const w = Math.max(120, Math.min(460, safe.length * 8 + 26));
  return `<svg width="${w}" height="32"><rect width="${w}" height="32" rx="6" fill="${fill}" fill-opacity="0.9" stroke="${stroke}" stroke-opacity="0.55" stroke-width="1"/><text x="12" y="20" fill="#e2e8f0" font-family="monospace" font-size="12" font-weight="bold">${safe}</text></svg>`;
}

export async function POST(req: Request) {
  try {
    const parsed = await parseJsonBody<Record<string, any>>(req);
    if (!parsed.ok) return parsed.response;
    const body = parsed.data;
    const { action, projectId } = body;

    if (!isValidGns3Id(projectId) || typeof action !== "string" || !action) {
      return NextResponse.json({ error: "projectId válido y action son requeridos" }, { status: 400 });
    }

    const client = getGNS3Client();

    if (action === "add_node") {
      const { templateId, name, x = 0, y = 0 } = body;
      if (!isValidGns3Id(templateId)) {
        return NextResponse.json({ error: "templateId inválido o faltante" }, { status: 400 });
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
        Math.round(Number(y) || 0),
        tpl?.compute_id || "local"
      );
      return NextResponse.json({ success: true, node: created });
    }

    if (action === "update_node") {
      const { nodeId, x, y, z, locked, symbol, name, properties, consoleType, consoleAutoStart, customAdapters } = body;
      if (!isValidGns3Id(nodeId)) {
        return NextResponse.json({ error: "nodeId inválido o faltante" }, { status: 400 });
      }
      const payload: Record<string, any> = {};
      if (typeof x === "number" && Number.isFinite(x)) payload.x = Math.round(x);
      if (typeof y === "number" && Number.isFinite(y)) payload.y = Math.round(y);
      if (typeof z === "number" && Number.isFinite(z)) payload.z = Math.round(z);
      if (typeof locked === "boolean") payload.locked = locked;
      if (typeof symbol === "string" && symbol.trim()) payload.symbol = symbol.trim();
      if (typeof name === "string" && name.trim()) payload.name = name.trim();
      if (typeof consoleType === "string" && consoleType.trim()) payload.console_type = consoleType.trim();
      if (typeof consoleAutoStart === "boolean") payload.console_auto_start = consoleAutoStart;
      if (Array.isArray(customAdapters)) payload.custom_adapters = customAdapters;
      if (properties && typeof properties === "object") payload.properties = properties;

      const updated = await client.updateNode(projectId, nodeId, payload);
      return NextResponse.json({ success: true, node: updated });
    }

    if (action === "move_nodes") {
      const { updates } = body;
      if (!Array.isArray(updates) || updates.length === 0) {
        return NextResponse.json({ error: "updates[] requerido" }, { status: 400 });
      }
      for (const u of updates) {
        if (!isValidGns3Id(u?.nodeId)) {
          return NextResponse.json({ error: "nodeId inválido en updates[]" }, { status: 400 });
        }
      }
      await Promise.all(
        updates.map((u: any) =>
          client.updateNode(projectId, String(u.nodeId), {
            x: Math.round(Number(u.x) || 0),
            y: Math.round(Number(u.y) || 0),
          })
        )
      );
      return NextResponse.json({ success: true, count: updates.length });
    }

    if (action === "duplicate_node") {
      const ids: string[] = Array.isArray(body.nodeIds)
        ? body.nodeIds
        : body.nodeId
        ? [String(body.nodeId)]
        : [];
      if (ids.length === 0 || !ids.every((id) => isValidGns3Id(id))) {
        return NextResponse.json({ error: "nodeId o nodeIds válido requerido" }, { status: 400 });
      }
      const existingNodes = await client.getProjectNodes(projectId);
      const created = [];
      for (const id of ids) {
        const src = existingNodes.find((n) => n.node_id === id);
        const targetX = (src?.x ?? 0) + 80;
        const targetY = (src?.y ?? 0) + 60;
        const targetZ = typeof src?.z === "number" ? src.z : 1;
        const dup = await client.duplicateNode(projectId, id, targetX, targetY, targetZ);
        created.push(dup);
      }
      return NextResponse.json({ success: true, nodes: created });
    }

    if (action === "batch_node_action") {
      const { nodeIds, nodeAction } = body;
      const ALLOWED_BATCH_ACTIONS = new Set([
        "start",
        "stop",
        "suspend",
        "reload",
        "delete",
        "lock",
        "unlock",
      ]);
      if (
        !Array.isArray(nodeIds) ||
        nodeIds.length === 0 ||
        !nodeIds.every((id) => isValidGns3Id(id)) ||
        typeof nodeAction !== "string" ||
        !ALLOWED_BATCH_ACTIONS.has(nodeAction)
      ) {
        return NextResponse.json({ error: "nodeIds[] válidos y nodeAction válido requeridos" }, { status: 400 });
      }
      const results = await Promise.allSettled(
        nodeIds.map(async (id: string) => {
          if (nodeAction === "start") return client.startNode(projectId, id);
          if (nodeAction === "stop") return client.stopNode(projectId, id);
          if (nodeAction === "suspend") return client.suspendNode(projectId, id);
          if (nodeAction === "reload") return client.reloadNode(projectId, id);
          if (nodeAction === "delete") return client.deleteNode(projectId, id);
          if (nodeAction === "lock") return client.updateNode(projectId, id, { locked: true });
          return client.updateNode(projectId, id, { locked: false });
        })
      );
      const failed = results.filter((r) => r.status === "rejected").length;
      return NextResponse.json({ success: true, total: nodeIds.length, failed });
    }

    if (action === "delete_node") {
      const { nodeId } = body;
      if (!isValidGns3Id(nodeId)) {
        return NextResponse.json({ error: "nodeId inválido o faltante" }, { status: 400 });
      }
      await client.deleteNode(projectId, nodeId);
      return NextResponse.json({ success: true });
    }

    if (action === "add_link") {
      const { nodeAId, adapterA = 0, portA = 0, nodeBId, adapterB = 0, portB = 0 } = body;
      if (!isValidGns3Id(nodeAId) || !isValidGns3Id(nodeBId)) {
        return NextResponse.json({ error: "nodeAId y nodeBId válidos son requeridos" }, { status: 400 });
      }
      if (
        !isFiniteNonNegInt(adapterA, 1024) ||
        !isFiniteNonNegInt(portA, 1024) ||
        !isFiniteNonNegInt(adapterB, 1024) ||
        !isFiniteNonNegInt(portB, 1024)
      ) {
        return NextResponse.json(
          { error: "adapterA, portA, adapterB y portB deben ser enteros no negativos válidos." },
          { status: 400 }
        );
      }
      const currentLinks = await client.getProjectLinks(projectId);
      const conflict = hasLinkPortConflict(
        currentLinks,
        nodeAId,
        adapterA,
        portA,
        nodeBId,
        adapterB,
        portB
      );
      if (conflict) {
        return NextResponse.json({ error: conflict }, { status: 409 });
      }

      const created = await client.createLink(
        projectId,
        nodeAId,
        adapterA,
        portA,
        nodeBId,
        adapterB,
        portB
      );
      return NextResponse.json({ success: true, link: created });
    }

    if (action === "update_link") {
      const { linkId, suspend, filters } = body;
      if (!isValidGns3Id(linkId)) {
        return NextResponse.json({ error: "linkId inválido o faltante" }, { status: 400 });
      }
      const payload: Record<string, any> = {};
      if (typeof suspend === "boolean") payload.suspend = suspend;
      if (filters && typeof filters === "object") payload.filters = filters;
      const updated = await client.updateLink(projectId, linkId, payload);
      return NextResponse.json({ success: true, link: updated });
    }

    if (action === "delete_link") {
      const { linkId } = body;
      if (!isValidGns3Id(linkId)) {
        return NextResponse.json({ error: "linkId inválido o faltante" }, { status: 400 });
      }
      await client.deleteLink(projectId, linkId);
      return NextResponse.json({ success: true });
    }

    if (action === "add_drawing") {
      const { kind = "note", text = "Nota", x = 0, y = 0, z, width, height, fill, stroke } = body;
      const drawing = await client.createDrawing(
        projectId,
        buildDrawingSvg({ kind, text, width, height, fill, stroke }),
        Math.round(Number(x) || 0),
        Math.round(Number(y) || 0),
        typeof z === "number" ? Math.round(z) : kind === "rect" || kind === "ellipse" ? 0 : 2
      );
      return NextResponse.json({ success: true, drawing });
    }

    if (action === "update_drawing") {
      const { drawingId, kind, text, x, y, z, locked, width, height, fill, stroke } = body;
      if (!isValidGns3Id(drawingId)) {
        return NextResponse.json({ error: "drawingId inválido o faltante" }, { status: 400 });
      }
      const payload: Record<string, any> = {};
      if (typeof x === "number") payload.x = Math.round(x);
      if (typeof y === "number") payload.y = Math.round(y);
      if (typeof z === "number") payload.z = Math.round(z);
      if (typeof locked === "boolean") payload.locked = locked;
      if (typeof text === "string" || kind || width || height || fill || stroke) {
        payload.svg = buildDrawingSvg({ kind, text, width, height, fill, stroke });
      }
      const updated = await client.updateDrawing(projectId, drawingId, payload);
      return NextResponse.json({ success: true, drawing: updated });
    }

    if (action === "delete_drawing") {
      const { drawingId } = body;
      if (!isValidGns3Id(drawingId)) {
        return NextResponse.json({ error: "drawingId inválido o faltante" }, { status: 400 });
      }
      await client.deleteDrawing(projectId, drawingId);
      return NextResponse.json({ success: true });
    }

    if (action === "clear_canvas") {
      await client.stopProject(projectId).catch(() => {});
      const [nodes, links, drawings] = await Promise.all([
        client.getProjectNodes(projectId),
        client.getProjectLinks(projectId),
        client.getProjectDrawings(projectId),
      ]);
      const stage1 = await Promise.allSettled([
        ...drawings.map((d) => client.deleteDrawing(projectId, d.drawing_id)),
        ...links.map((lk) => client.deleteLink(projectId, lk.link_id)),
      ]);
      const stage2 = await Promise.allSettled(nodes.map((n) => client.deleteNode(projectId, n.node_id)));
      const failed = [...stage1, ...stage2].filter((r) => r.status === "rejected").length;
      if (failed > 0) {
        return NextResponse.json(
          { error: `No se pudieron eliminar ${failed} elementos del lienzo en GNS3.`, failed },
          { status: 502 }
        );
      }
      return NextResponse.json({ success: true });
    }

    if (action === "backup_configs") {
      const nodes = await client.getProjectNodes(projectId);
      const host = getGns3HostMeta().hostname;
      const targets = nodes.filter(
        (n) =>
          n.status === "started" &&
          typeof n.console === "number" &&
          (n.console_type || "telnet") === "telnet"
      );

      const backups = await Promise.all(
        targets.map(async (n) => {
          const hint = `${n.name} ${n.node_type} ${n.properties?.hda_disk_image || ""}`;
          const cmd = getBackupCommandForTemplate(hint);
          const outMap = await runDeviceCommandsTelnet(host, n.console!, hint, [cmd], undefined, 1300);
          return {
            nodeId: n.node_id,
            name: n.name,
            command: cmd,
            output: (outMap[cmd] || "").trim() || "(sin respuesta CLI todavía)",
          };
        })
      );

      return NextResponse.json({ success: true, backups });
    }

    return NextResponse.json({ error: `Acción desconocida: ${action}` }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Error operando Studio GNS3" }, { status: 500 });
  }
}

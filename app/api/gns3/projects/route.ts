import { NextResponse } from "next/server";
import { getGNS3Client } from "@/lib/gns3-client";
import { getGns3HostMeta } from "@/lib/settings";
import { mapNodePortsWithLinks } from "@/lib/gns3-catalog";
import { isValidGns3Id, parseJsonBody } from "@/lib/api-validation";

export const dynamic = "force-dynamic";

function buildProjectSnapshot(
  projectId: string,
  projectName: string,
  nodes: any[],
  links: any[],
  drawings: any[]
) {
  const { baseUrl, hostname } = getGns3HostMeta();
  const nodeNameById = new Map<string, string>();
  const nodeById = new Map<string, any>();
  for (const n of nodes) {
    nodeNameById.set(n.node_id, n.name);
    nodeById.set(n.node_id, n);
  }

  const devices = nodes.map((n) => ({
    nodeId: n.node_id,
    name: n.name,
    status: n.status,
    nodeType: n.node_type,
    symbol: n.symbol,
    locked: !!n.locked,
    z: typeof n.z === "number" ? n.z : 1,
    x: typeof n.x === "number" ? n.x : 0,
    y: typeof n.y === "number" ? n.y : 0,
    consolePort: n.console,
    consoleType: n.console_type || "telnet",
    consoleAutoStart: !!n.console_auto_start,
    auxPort: n.aux,
    ram: n.properties?.ram,
    adapters: n.properties?.adapters,
    diskImage: n.properties?.hda_disk_image,
    properties: n.properties || {},
    customAdapters: n.custom_adapters || [],
    telnetUrl: n.console ? `telnet://${hostname}:${n.console}` : null,
    webUrl: `${baseUrl}/static/web-ui/server/1/project/${projectId}`,
    webConsoleUrl: `${baseUrl}/static/web-ui/server/1/project/${projectId}/nodes/${n.node_id}`,
    ports: mapNodePortsWithLinks(n, links, nodeNameById, nodeById),
  }));

  const mappedLinks = links
    .filter((lk) => Array.isArray(lk.nodes) && lk.nodes.length >= 2)
    .map((lk) => {
      const n0 = nodes.find((x) => x.node_id === lk.nodes[0].node_id);
      const n1 = nodes.find((x) => x.node_id === lk.nodes[1].node_id);
      if (!n0 || !n1) return null;

      const findPort = (node: any, ad: number, pt: number) => {
        const list = Array.isArray(node.ports) ? node.ports : [];
        const idx = list.findIndex((p: any) => p.adapter_number === ad && p.port_number === pt);
        const pObj = idx >= 0 ? list[idx] : null;
        return {
          idx: idx >= 0 ? idx : node.node_type === "qemu" ? ad : pt,
          label: pObj?.short_name || pObj?.name || `e${ad}/${pt}`,
          fullName: pObj?.name || pObj?.short_name || `e${ad}/${pt}`,
        };
      };

      const pA = findPort(n0, lk.nodes[0].adapter_number, lk.nodes[0].port_number);
      const pB = findPort(n1, lk.nodes[1].adapter_number, lk.nodes[1].port_number);

      return {
        linkId: lk.link_id,
        a: n0.name,
        aNodeId: n0.node_id,
        aPort: pA.idx,
        aPortLabel: pA.label,
        aPortName: pA.fullName,
        b: n1.name,
        bNodeId: n1.node_id,
        bPort: pB.idx,
        bPortLabel: pB.label,
        bPortName: pB.fullName,
        capturing: !!lk.capturing,
        suspend: !!lk.suspend,
        filters: lk.filters || {},
      };
    })
    .filter(Boolean);

  return {
    projectId,
    projectName,
    gns3Host: hostname,
    webProjectUrl: `${baseUrl}/static/web-ui/server/1/project/${projectId}`,
    devices,
    links: mappedLinks,
    drawings: drawings.map((d) => ({
      drawingId: d.drawing_id,
      svg: d.svg,
      x: d.x,
      y: d.y,
      z: typeof d.z === "number" ? d.z : 1,
      locked: !!d.locked,
      rotation: d.rotation || 0,
      ...parseDrawingSvgMeta(d.svg),
    })),
  };
}

function parseDrawingSvgMeta(svg: string): {
  kind: "note" | "rect" | "ellipse" | "line";
  text: string;
  width: number;
  height: number;
  fill?: string;
  stroke?: string;
} {
  const s = String(svg || "");
  const textMatch = s.match(/<text[^>]*>([\s\S]*?)<\/text>/i);
  const text = textMatch
    ? textMatch[1].replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim()
    : "";
  const wMatch = s.match(/<svg[^>]*\swidth=["']?(\d+(?:\.\d+)?)/i);
  const hMatch = s.match(/<svg[^>]*\sheight=["']?(\d+(?:\.\d+)?)/i);
  const width = wMatch ? Math.max(40, Math.round(Number(wMatch[1]))) : 160;
  const height = hMatch ? Math.max(24, Math.round(Number(hMatch[1]))) : 40;
  const fillMatch = s.match(/<(?:rect|ellipse)[^>]*\sfill=["']([^"']+)/i);
  const strokeMatch = s.match(/<(?:rect|ellipse|line)[^>]*\sstroke=["']([^"']+)/i);

  let kind: "note" | "rect" | "ellipse" | "line" = "note";
  if (/<ellipse/i.test(s)) kind = "ellipse";
  else if (/<line/i.test(s) && !/<text/i.test(s)) kind = "line";
  else if (/<rect/i.test(s) && !/<text/i.test(s)) kind = "rect";
  else if (/<rect/i.test(s) && width >= 140 && height >= 70) kind = "rect";

  return {
    kind,
    text,
    width,
    height,
    fill: fillMatch?.[1],
    stroke: strokeMatch?.[1],
  };
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get("projectId");
    const downloadExport = searchParams.get("export") === "1";

    if (projectId && !isValidGns3Id(projectId)) {
      return NextResponse.json({ error: "projectId inválido" }, { status: 400 });
    }

    const client = getGNS3Client();
    const status = await client.checkStatus();
    if (!status.online) {
      return NextResponse.json({ online: false, error: status.error || "GNS3 offline", projects: [] });
    }

    if (projectId && downloadExport) {
      const projects = await client.getProjects();
      const proj = projects.find((p) => p.project_id === projectId);
      const safeName = (proj?.name || projectId).replace(/[^a-zA-Z0-9._-]+/g, "_");
      await client.stopProject(projectId).catch(() => {});
      const zipBuf = await client.exportProject(projectId);
      return new Response(new Uint8Array(zipBuf), {
        headers: {
          "Content-Type": "application/zip",
          "Content-Disposition": `attachment; filename="${safeName}.gns3project"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const projects = await client.getProjects();

    if (projectId) {
      const found = projects.find((p) => p.project_id === projectId);
      if (!found) {
        return NextResponse.json({ error: "Proyecto no encontrado en GNS3" }, { status: 404 });
      }
      if (found.status !== "opened") {
        await client.openProject(projectId);
      }
      const [nodes, links, drawings, computes, gns3Snapshots] = await Promise.all([
        client.getProjectNodes(projectId),
        client.getProjectLinks(projectId),
        client.getProjectDrawings(projectId),
        client.getComputes().catch(() => []),
        client.getProjectSnapshots(projectId).catch(() => []),
      ]);

      return NextResponse.json({
        online: true,
        projects,
        projectMeta: found,
        snapshots: Array.isArray(gns3Snapshots) ? gns3Snapshots : [],
        computes: Array.isArray(computes)
          ? computes.map((c: any) => ({
              computeId: c.compute_id,
              name: c.name || c.compute_id,
              connected: !!c.connected,
              cpuUsage: typeof c.cpu_usage_percent === "number" ? c.cpu_usage_percent : null,
              memoryUsage: typeof c.memory_usage_percent === "number" ? c.memory_usage_percent : null,
            }))
          : [],
        snapshot: buildProjectSnapshot(projectId, found.name, nodes, links, drawings),
      });
    }

    return NextResponse.json({
      online: true,
      version: status.version,
      projects: projects.map((p) => ({
        ...p,
        isCurriculum: p.name.startsWith("networkstudio-lab-"),
      })),
    });
  } catch (err: any) {
    return NextResponse.json({ online: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const contentType = req.headers.get("content-type") || "";
    const client = getGNS3Client();

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      const file = form.get("file");
      const rawName = String(form.get("name") || "").trim();
      if (!(file instanceof File)) {
        return NextResponse.json({ error: "Archivo .gns3project requerido" }, { status: 400 });
      }
      const MAX_PROJECT_IMPORT_BYTES = 256 * 1024 * 1024;
      if (file.size > MAX_PROJECT_IMPORT_BYTES) {
        return NextResponse.json(
          { error: "El archivo .gns3project excede el límite permitido de 256 MB." },
          { status: 413 }
        );
      }
      const buf = Buffer.from(await file.arrayBuffer());
      const projectUuid = crypto.randomUUID();
      const baseName = rawName || file.name.replace(/\.gns3project$/i, "").trim() || `imported-${Date.now()}`;
      const imported = await client.importProject(projectUuid, buf, baseName);
      return NextResponse.json({ success: true, project: imported });
    }

    const parsed = await parseJsonBody<Record<string, any>>(req);
    if (!parsed.ok) return parsed.response;
    const body = parsed.data;
    const { action = "create", name, projectId } = body;

    if (action !== "create" && !isValidGns3Id(projectId)) {
      return NextResponse.json({ error: "projectId inválido o faltante" }, { status: 400 });
    }

    if (action === "create") {
      const cleanName = String(name || "").trim() || `studio-${Date.now()}`;
      const projects = await client.getProjects();
      const dup = projects.find((p) => p.name.toLowerCase() === cleanName.toLowerCase());
      if (dup) {
        return NextResponse.json(
          { error: `Ya existe un proyecto llamado "${cleanName}" en GNS3.` },
          { status: 409 }
        );
      }
      const created = await client.createEmptyProject(cleanName);
      return NextResponse.json({
        success: true,
        project: created,
        snapshot: buildProjectSnapshot(created.project_id, created.name, [], [], []),
      });
    }

    if (action === "duplicate" && projectId) {
      const cleanName = String(name || "").trim() || `copia-${Date.now()}`;
      const duplicated = await client.duplicateProject(projectId, cleanName);
      return NextResponse.json({ success: true, project: duplicated });
    }

    if (action === "close" && projectId) {
      await client.closeProject(projectId);
      return NextResponse.json({ success: true });
    }

    if (action === "start_all" && projectId) {
      await client.startProject(projectId);
      return NextResponse.json({ success: true });
    }

    if (action === "stop_all" && projectId) {
      await client.stopProject(projectId);
      return NextResponse.json({ success: true });
    }

    if (action === "suspend_all" && projectId) {
      await client.suspendProject(projectId);
      return NextResponse.json({ success: true });
    }

    if (action === "reload_all" && projectId) {
      await client.reloadProject(projectId);
      return NextResponse.json({ success: true });
    }

    if (action === "update_project" && projectId) {
      const payload: Record<string, any> = {};
      if (typeof body.name === "string" && body.name.trim()) payload.name = body.name.trim();
      if (typeof body.auto_open === "boolean") payload.auto_open = body.auto_open;
      if (typeof body.auto_close === "boolean") payload.auto_close = body.auto_close;
      if (typeof body.auto_start === "boolean") payload.auto_start = body.auto_start;
      if (typeof body.scene_width === "number") payload.scene_width = Math.round(body.scene_width);
      if (typeof body.scene_height === "number") payload.scene_height = Math.round(body.scene_height);
      const updated = await client.updateProject(projectId, payload);
      return NextResponse.json({ success: true, project: updated });
    }

    if (action === "create_snapshot" && projectId) {
      const snapName = String(name || "").trim() || `Snapshot ${new Date().toLocaleString()}`;
      const snap = await client.createProjectSnapshot(projectId, snapName);
      return NextResponse.json({ success: true, snapshot: snap });
    }

    if (action === "restore_snapshot" && projectId && body.snapshotId) {
      if (!isValidGns3Id(body.snapshotId)) {
        return NextResponse.json({ error: "snapshotId inválido" }, { status: 400 });
      }
      const restored = await client.restoreProjectSnapshot(projectId, String(body.snapshotId));
      return NextResponse.json({ success: true, snapshot: restored });
    }

    if (action === "delete_snapshot" && projectId && body.snapshotId) {
      if (!isValidGns3Id(body.snapshotId)) {
        return NextResponse.json({ error: "snapshotId inválido" }, { status: 400 });
      }
      await client.deleteProjectSnapshot(projectId, String(body.snapshotId));
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Acción o projectId inválido" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get("projectId");
    const confirmCurriculum = searchParams.get("confirmCurriculum") === "1";

    if (!isValidGns3Id(projectId)) {
      return NextResponse.json({ error: "projectId requerido o inválido" }, { status: 400 });
    }

    const client = getGNS3Client();
    const projects = await client.getProjects();
    const target = projects.find((p) => p.project_id === projectId);

    if (target?.name.startsWith("networkstudio-lab-") && !confirmCurriculum) {
      return NextResponse.json(
        { error: "Proyecto de laboratorio del currículo protegido. Confirma explícitamente para eliminar." },
        { status: 403 }
      );
    }

    await client.deleteProject(projectId);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

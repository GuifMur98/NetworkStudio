import { NextResponse } from "next/server";
import { getGNS3Client } from "@/lib/gns3-client";
import { getGns3HostMeta } from "@/lib/settings";
import { mapNodePortsWithLinks } from "@/lib/gns3-catalog";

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
  for (const n of nodes) nodeNameById.set(n.node_id, n.name);

  const devices = nodes.map((n) => ({
    nodeId: n.node_id,
    name: n.name,
    status: n.status,
    nodeType: n.node_type,
    x: typeof n.x === "number" ? n.x : 0,
    y: typeof n.y === "number" ? n.y : 0,
    consolePort: n.console,
    consoleType: n.console_type || "telnet",
    consoleAutoStart: !!n.console_auto_start,
    ram: n.properties?.ram,
    adapters: n.properties?.adapters,
    diskImage: n.properties?.hda_disk_image,
    properties: n.properties || {},
    customAdapters: n.custom_adapters || [],
    telnetUrl: n.console ? `telnet://${hostname}:${n.console}` : null,
    webUrl: `${baseUrl}/static/web-ui/server/1/project/${projectId}`,
    webConsoleUrl: `${baseUrl}/static/web-ui/server/1/project/${projectId}/nodes/${n.node_id}`,
    ports: mapNodePortsWithLinks(n, links, nodeNameById),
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
        return {
          idx: idx >= 0 ? idx : node.node_type === "qemu" ? ad : pt,
          label: (idx >= 0 ? list[idx].short_name || list[idx].name : null) || `e${ad}/${pt}`,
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
        b: n1.name,
        bNodeId: n1.node_id,
        bPort: pB.idx,
        bPortLabel: pB.label,
        capturing: !!lk.capturing,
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
      z: d.z,
      text: extractDrawingText(d.svg),
    })),
  };
}

function extractDrawingText(svg: string): string {
  const m = String(svg || "").match(/<text[^>]*>([\s\S]*?)<\/text>/i);
  if (!m) return "";
  return m[1]
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get("projectId");
    const downloadExport = searchParams.get("export") === "1";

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
      const [nodes, links, drawings] = await Promise.all([
        client.getProjectNodes(projectId),
        client.getProjectLinks(projectId),
        client.getProjectDrawings(projectId),
      ]);

      return NextResponse.json({
        online: true,
        projects,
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
    const body = await req.json();
    const { action = "create", name, projectId } = body;
    const client = getGNS3Client();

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

    if (!projectId) {
      return NextResponse.json({ error: "projectId requerido" }, { status: 400 });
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

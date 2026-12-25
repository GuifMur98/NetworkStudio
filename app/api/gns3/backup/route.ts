import { NextResponse } from "next/server";
import { getGNS3Client } from "@/lib/gns3-client";
import { getGns3HostMeta } from "@/lib/settings";
import { getBackupCommandForTemplate, runDeviceCommandsTelnet } from "@/lib/gns3-telnet";
import { isValidGns3Id, parseJsonBody } from "@/lib/api-validation";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const parsed = await parseJsonBody<Record<string, any>>(req);
    if (!parsed.ok) return parsed.response;
    const projectId = parsed.data.projectId;
    if (!isValidGns3Id(projectId)) {
      return NextResponse.json({ error: "Valid projectId is required" }, { status: 400 });
    }

    const client = getGNS3Client();
    const { hostname } = getGns3HostMeta();
    const [projects, nodes] = await Promise.all([
      client.getProjects().catch(() => []),
      client.getProjectNodes(projectId),
    ]);
    const project = projects.find((p) => p.project_id === projectId) || null;

    const startedTelnet = nodes.filter(
      (n) =>
        n.status === "started" &&
        typeof n.console === "number" &&
        (!n.console_type || n.console_type === "telnet")
    );

    const results = await Promise.all(
      startedTelnet.map(async (n) => {
        const hint = `${n.name} ${n.node_type} ${n.properties?.hda_disk_image || ""}`;
        const cmd = getBackupCommandForTemplate(hint);
        const cmds = cmd === "ip -brief addr && ip route" ? ["ip -brief addr", "ip route"] : [cmd];
        const outputs = await runDeviceCommandsTelnet(hostname, n.console!, hint, cmds, undefined, 1400);
        const config = cmds
          .map((c) => `# ${c}\n${(outputs[c] || "").trim()}`)
          .join("\n\n")
          .trim();
        return {
          nodeId: n.node_id,
          name: n.name,
          port: n.console,
          config: config || "[Sin salida CLI en consola]",
        };
      })
    );

    const header = [
      `# NetworkStudio CLI Configuration Backup`,
      `# Project: ${project?.name || projectId}`,
      `# Host: ${hostname}`,
      `# Captured: ${new Date().toISOString()}`,
      `# Devices: ${results.length}`,
      "",
    ].join("\n");

    const bundle =
      header +
      results
        .map(
          (r) =>
            `====================================================================\n` +
            `DEVICE: ${r.name} (Telnet :${r.port})\n` +
            `====================================================================\n` +
            `${r.config}\n`
        )
        .join("\n");

    return NextResponse.json({
      ok: true,
      projectName: project?.name || projectId,
      deviceCount: results.length,
      bundle,
      devices: results,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "No se pudo capturar el backup CLI" },
      { status: 500 }
    );
  }
}

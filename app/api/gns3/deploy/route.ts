import { NextResponse } from "next/server";
import net from "node:net";
import { getGNS3Client, GNS3Node, GNS3Template } from "@/lib/gns3-client";
import { getLab, Lab, LabDevice, LabLink } from "@/lib/content";
import { getDb } from "@/lib/db";
import { getGns3HostMeta } from "@/lib/settings";
import { mapNodePortsWithLinks } from "@/lib/gns3-catalog";

export const dynamic = "force-dynamic";

const SANDBOX_PRESETS: Record<
  string,
  { title: string; devices: LabDevice[]; links: LabLink[] }
> = {
  "ccna-free-3r": {
    title: "Sandbox 3 Routers OSPF",
    devices: [
      { name: "R1", template: "vios-l3", x: -180, y: 0 },
      { name: "R2", template: "vios-l3", x: 0, y: -150 },
      { name: "R3", template: "vios-l3", x: 180, y: 0 },
    ],
    links: [
      { a: "R1", aPort: 0, b: "R2", bPort: 0 },
      { a: "R2", aPort: 1, b: "R3", bPort: 0 },
      { a: "R1", aPort: 1, b: "R3", bPort: 1 },
    ],
  },
  "ccna-free-2s-2p": {
    title: "Sandbox 2 Switches + 2 PCs",
    devices: [
      { name: "SW1", template: "vios-l2", x: -120, y: -60 },
      { name: "SW2", template: "vios-l2", x: 120, y: -60 },
      { name: "PC1", template: "vpcs", x: -120, y: 120 },
      { name: "PC2", template: "vpcs", x: 120, y: 120 },
    ],
    links: [
      { a: "SW1", aPort: 0, b: "SW2", bPort: 0 },
      { a: "SW1", aPort: 1, b: "SW2", bPort: 1 },
      { a: "SW1", aPort: 2, b: "PC1", bPort: 0 },
      { a: "SW2", aPort: 2, b: "PC2", bPort: 0 },
    ],
  },
  "sec-free-fgt-cisco": {
    title: "Sandbox FortiGate + Cisco + Linux",
    devices: [
      { name: "FGT1", template: "fortigate", x: 0, y: -120 },
      { name: "R1", template: "vios-l3", x: -160, y: 80 },
      { name: "SRV1", template: "noble-linux", x: 160, y: 80 },
    ],
    links: [
      { a: "FGT1", aPort: 0, b: "R1", bPort: 0 },
      { a: "FGT1", aPort: 1, b: "SRV1", bPort: 0 },
    ],
  },
  "ccnp-free-bgp-mpls": {
    title: "Sandbox CCNP Core BGP & L2",
    devices: [
      { name: "CORE-1", template: "vios-l3", x: -150, y: -120 },
      { name: "CORE-2", template: "vios-l3", x: 150, y: -120 },
      { name: "DIST-1", template: "vios-l2", x: -150, y: 80 },
      { name: "DIST-2", template: "vios-l2", x: 150, y: 80 },
    ],
    links: [
      { a: "CORE-1", aPort: 0, b: "CORE-2", bPort: 0 },
      { a: "CORE-1", aPort: 1, b: "DIST-1", bPort: 0 },
      { a: "CORE-2", aPort: 1, b: "DIST-2", bPort: 0 },
      { a: "DIST-1", aPort: 1, b: "DIST-2", bPort: 1 },
    ],
  },
};

function getHostMeta() {
  return getGns3HostMeta();
}

function mapNodesOutput(nodes: GNS3Node[], projectId: string, links: any[] = []) {
  const { baseUrl, hostname } = getHostMeta();
  const nameById = new Map<string, string>();
  const byId = new Map<string, GNS3Node>();
  for (const n of nodes) {
    nameById.set(n.node_id, n.name);
    byId.set(n.node_id, n);
  }
  return nodes.map((n) => ({
    nodeId: n.node_id,
    name: n.name,
    status: n.status,
    nodeType: n.node_type,
    consolePort: n.console,
    consoleType: n.console_type || "telnet",
    telnetUrl: n.console ? `telnet://${hostname}:${n.console}` : null,
    webUrl: `${baseUrl}/static/web-ui/server/1/project/${projectId}`,
    webConsoleUrl: `${baseUrl}/static/web-ui/server/1/project/${projectId}/nodes/${n.node_id}`,
    ports: mapNodePortsWithLinks(n, links, nameById, byId),
  }));
}

function resolvePort(node: GNS3Node, logicalIndex: number) {
  if (node.ports && node.ports[logicalIndex]) {
    return {
      adapter: node.ports[logicalIndex].adapter_number,
      port: node.ports[logicalIndex].port_number,
    };
  }
  if (node.node_type === "qemu") {
    return { adapter: logicalIndex, port: 0 };
  }
  return { adapter: 0, port: logicalIndex };
}

function resolveLogicalPortIndex(node: GNS3Node, adapterNumber: number, portNumber: number): number {
  if (node.ports && node.ports.length > 0) {
    const idx = node.ports.findIndex(
      (p) => p.adapter_number === adapterNumber && p.port_number === portNumber
    );
    if (idx >= 0) return idx;
  }
  return node.node_type === "qemu" ? adapterNumber : portNumber;
}

function mapLinksOutput(links: any[], nodes: GNS3Node[]) {
  const byId = new Map<string, GNS3Node>();
  nodes.forEach((n) => byId.set(n.node_id, n));

  return links
    .filter((lk) => Array.isArray(lk.nodes) && lk.nodes.length >= 2)
    .map((lk) => {
      const n0 = byId.get(lk.nodes[0].node_id);
      const n1 = byId.get(lk.nodes[1].node_id);
      if (!n0 || !n1) return null;
      return {
        linkId: lk.link_id,
        a: n0.name,
        aPort: resolveLogicalPortIndex(n0, lk.nodes[0].adapter_number, lk.nodes[0].port_number),
        b: n1.name,
        bPort: resolveLogicalPortIndex(n1, lk.nodes[1].adapter_number, lk.nodes[1].port_number),
        capturing: !!lk.capturing,
      };
    })
    .filter(Boolean);
}

function cidrToMask(prefixLen: number): string {
  const mask = prefixLen === 0 ? 0 : (~0 << (32 - prefixLen)) >>> 0;
  return [(mask >>> 24) & 255, (mask >>> 16) & 255, (mask >>> 8) & 255, mask & 255].join(".");
}

function parseIpAndMask(rawIp: string): { ip: string; mask: string; isV6: boolean } | null {
  const cleaned = rawIp.trim().split(" ")[0];
  if (!cleaned) return null;
  if (cleaned.includes(":")) {
    return { ip: cleaned, mask: "", isV6: true };
  }
  if (cleaned.includes("/")) {
    const [ip, prefixStr] = cleaned.split("/");
    const prefix = Number(prefixStr);
    if (!ip || Number.isNaN(prefix)) return null;
    return { ip, mask: cidrToMask(prefix), isV6: false };
  }
  return { ip: cleaned, mask: "255.255.255.0", isV6: false };
}

function stripTelnetIac(data: Buffer): string {
  const out: number[] = [];
  let i = 0;
  while (i < data.length) {
    if (data[i] === 0xff && i + 1 < data.length) {
      const cmd = data[i + 1];
      if (cmd >= 251 && cmd <= 254) i += 3;
      else if (cmd === 250) {
        i += 2;
        while (i < data.length - 1 && !(data[i] === 0xff && data[i + 1] === 240)) i++;
        i += 2;
      } else i += 2;
    } else {
      out.push(data[i]);
      i++;
    }
  }
  return Buffer.from(out).toString("utf8");
}

async function sendCliLines(
  host: string,
  port: number,
  lines: string[],
  credentials?: { enable?: string }
): Promise<{ ok: boolean; log: string }> {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let buffer = "";
    let finished = false;

    const finish = (ok: boolean) => {
      if (finished) return;
      finished = true;
      try {
        socket.destroy();
      } catch {}
      resolve({ ok, log: buffer.slice(-500) });
    };

    const timer = setTimeout(() => finish(false), 16000);
    socket.on("error", () => {
      clearTimeout(timer);
      finish(false);
    });
    socket.on("data", (d) => {
      buffer += stripTelnetIac(d);
    });

    socket.connect(port, host, async () => {
      const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
      socket.write("\r\n");
      await wait(700);
      if (buffer.includes("[yes/no]")) {
        socket.write("no\r\n");
        await wait(1200);
      }
      if (/Password:/i.test(buffer.slice(-80)) && credentials?.enable) {
        socket.write(`${credentials.enable}\r\n`);
        await wait(350);
      }
      for (const line of lines) {
        socket.write(`${line}\r\n`);
        await wait(140);
      }
      await wait(400);
      clearTimeout(timer);
      finish(true);
    });
  });
}

async function applyBaseLabConfigs(hostname: string, lab: Lab, nodes: GNS3Node[]) {
  const results: { device: string; ok: boolean; linesCount: number }[] = [];

  for (const dev of lab.devices) {
    const node = nodes.find((n) => n.name === dev.name);
    if (!node || node.status !== "started" || !node.console) continue;

    let lines: string[] = [];
    if (lab.initialConfigs && lab.initialConfigs[dev.name]) {
      lines = lab.initialConfigs[dev.name]
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
    } else {
      const devAddrs = (lab.addressing || []).filter((a) => a.device === dev.name);
      if (devAddrs.length === 0) continue;

      if (node.node_type === "vpcs" || dev.template.toLowerCase().includes("vpcs")) {
        const primary = parseIpAndMask(devAddrs[0].ip);
        if (primary && !primary.isV6) {
          const gw = devAddrs[0].gateway && devAddrs[0].gateway !== "—" ? ` ${devAddrs[0].gateway}` : "";
          lines.push(`set pcname ${dev.name}`);
          lines.push(`ip ${primary.ip} ${primary.mask}${gw}`);
        }
      } else if (
        dev.template.toLowerCase().includes("vios") ||
        dev.template.toLowerCase().includes("router") ||
        dev.template.toLowerCase().includes("switch")
      ) {
        lines.push("enable");
        if (lab.credentials?.enable) lines.push(lab.credentials.enable);
        lines.push("configure terminal");
        lines.push(`hostname ${dev.name}`);
        lines.push("no ip domain-lookup");
        for (const a of devAddrs) {
          if (!a.interface || a.interface.toLowerCase().includes("dhcp")) continue;
          const parsed = parseIpAndMask(a.ip);
          lines.push(`interface ${a.interface}`);
          if (parsed && !parsed.isV6 && /^\d+\.\d+\.\d+\.\d+$/.test(parsed.ip)) {
            lines.push(`ip address ${parsed.ip} ${parsed.mask}`);
          } else if (parsed && parsed.isV6) {
            lines.push("ipv6 unicast-routing");
            lines.push(`ipv6 address ${parsed.ip}`);
          }
          lines.push("no shutdown");
        }
        lines.push("end");
      } else if (dev.template.toLowerCase().includes("fortigate")) {
        lines.push("config system interface");
        for (const a of devAddrs) {
          if (!a.interface || a.interface.toLowerCase().includes("dhcp")) continue;
          const parsed = parseIpAndMask(a.ip);
          if (parsed && !parsed.isV6 && /^\d+\.\d+\.\d+\.\d+$/.test(parsed.ip)) {
            lines.push(`edit "${a.interface}"`);
            lines.push(`set ip ${parsed.ip} ${parsed.mask}`);
            lines.push("set allowaccess ping ssh https");
            lines.push("next");
          }
        }
        lines.push("end");
      } else if (dev.template.toLowerCase().includes("asa")) {
        lines.push("enable");
        if (lab.credentials?.enable) lines.push(lab.credentials.enable);
        lines.push("configure terminal");
        lines.push(`hostname ${dev.name}`);
        devAddrs.forEach((a, idx) => {
          if (!a.interface || a.interface.toLowerCase().includes("dhcp")) return;
          const parsed = parseIpAndMask(a.ip);
          if (parsed && !parsed.isV6 && /^\d+\.\d+\.\d+\.\d+$/.test(parsed.ip)) {
            const isInside = a.ip.startsWith("192.168.") || a.ip.startsWith("10.") || idx > 0;
            lines.push(`interface ${a.interface}`);
            lines.push(`nameif ${isInside ? "inside" : "outside"}`);
            lines.push(`security-level ${isInside ? 100 : 0}`);
            lines.push(`ip address ${parsed.ip} ${parsed.mask}`);
            lines.push("no shutdown");
          }
        });
        lines.push("end");
      } else if (dev.template.toLowerCase().includes("linux") || dev.template.toLowerCase().includes("noble")) {
        for (const a of devAddrs) {
          if (!a.interface || a.interface.toLowerCase().includes("dhcp")) continue;
          const cleaned = a.ip.trim().split(" ")[0];
          if (cleaned) {
            lines.push(`sudo ip addr replace ${cleaned} dev ${a.interface}`);
            lines.push(`sudo ip link set ${a.interface} up`);
            if (a.gateway && a.gateway !== "—") {
              lines.push(`sudo ip route replace default via ${a.gateway}`);
            }
          }
        }
      }
    }

    if (lines.length === 0) continue;
    const res = await sendCliLines(hostname, node.console, lines, lab.credentials);
    results.push({ device: dev.name, ok: res.ok, linesCount: lines.length });
  }

  return results;
}

function resolveTemplate(devTemplate: string, templates: GNS3Template[]): GNS3Template | undefined {
  const tKey = devTemplate.toLowerCase().trim();
  const exact = templates.find((t) => t.name.toLowerCase() === tKey);
  if (exact) return exact;

  const matched = templates.find((t) => {
    const n = t.name.toLowerCase();
    const disk = String(t.hda_disk_image || "").toLowerCase();
    return (
      n.includes(tKey) ||
      (tKey === "vwlc" && (n.includes("vwlc") || disk.includes("vwlc"))) ||
      (tKey.includes("linux") && (n.includes("noble") || n.includes("ubuntu"))) ||
      (tKey.includes("switch") && n.includes("l2")) ||
      (tKey.includes("router") && n.includes("l3")) ||
      (tKey === "fortimanager" && (n.includes("fortimanager") || disk.includes("fmg_"))) ||
      (tKey === "fortianalyzer" && (n.includes("fortianalyzer") || disk.includes("faz_"))) ||
      (tKey.includes("ftd") && disk.includes("ftd")) ||
      (tKey.includes("fmc") && disk.includes("fmc")) ||
      (tKey.includes("vbond") && disk.includes("vbond")) ||
      (tKey.includes("vedge") && disk.includes("vedge")) ||
      (tKey.includes("pfsense") && (n.includes("pfsense") || disk.includes("pfsense"))) ||
      (tKey.includes("c8000") && (n.includes("c8000") || disk.includes("c8000"))) ||
      (tKey.includes("csr1000") && (n.includes("csr1000") || disk.includes("csr1000"))) ||
      (tKey.includes("nexus9300") && (n.includes("nexus9300") || disk.includes("nexus9300")))
    );
  });

  if (matched) return matched;
  if (tKey === "linux" || tKey === "noble-linux") {
    return templates.find((t) => t.name.toLowerCase().includes("linux"));
  }
  return undefined;
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const labSlug = searchParams.get("labSlug");
    const sandboxPreset = searchParams.get("sandboxPreset");
    const sandboxSlug = searchParams.get("sandboxSlug");
    const targetSlug =
      labSlug ||
      (sandboxPreset ? `sandbox-${sandboxPreset}` : sandboxSlug ? `sandbox-${sandboxSlug}` : null);

    if (!targetSlug) {
      return NextResponse.json({ error: "labSlug or sandboxPreset required" }, { status: 400 });
    }

    const client = getGNS3Client();
    const status = await client.checkStatus();
    if (!status.online) {
      return NextResponse.json({ deployed: false, running: false, online: false });
    }

    const projectName = `networkstudio-${targetSlug}`;
    const projects = await client.getProjects();
    const existing = projects.find((p) => p.name === projectName);
    if (!existing) {
      return NextResponse.json({ deployed: false, running: false, online: true });
    }

    if (existing.status !== "opened") {
      await client.openProject(existing.project_id);
    }

    const [nodes, links] = await Promise.all([
      client.getProjectNodes(existing.project_id),
      client.getProjectLinks(existing.project_id),
    ]);
    const anyStarted = nodes.some((n) => n.status === "started");
    const { baseUrl, hostname } = getHostMeta();

    return NextResponse.json({
      deployed: nodes.length > 0,
      running: anyStarted,
      online: true,
      projectId: existing.project_id,
      projectName,
      gns3Host: hostname,
      webProjectUrl: `${baseUrl}/static/web-ui/server/1/project/${existing.project_id}`,
      devices: mapNodesOutput(nodes, existing.project_id, links),
      links: mapLinksOutput(links, nodes),
    });
  } catch (err: any) {
    return NextResponse.json({ deployed: false, running: false, error: err.message });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      labSlug,
      sandboxPreset,
      sandboxSlug,
      customDevices,
      customLinks,
      action = "start",
    } = body;

    let targetSlug = labSlug;
    let devicesSpec: LabDevice[] = [];
    let linksSpec: LabLink[] = [];
    let activeLab: Lab | null = null;

    if (Array.isArray(customDevices) && customDevices.length > 0) {
      targetSlug = `sandbox-${sandboxSlug || sandboxPreset || "custom"}`;
      devicesSpec = customDevices;
      linksSpec = Array.isArray(customLinks) ? customLinks : [];
    } else if (sandboxPreset && SANDBOX_PRESETS[sandboxPreset]) {
      targetSlug = `sandbox-${sandboxPreset}`;
      devicesSpec = SANDBOX_PRESETS[sandboxPreset].devices;
      linksSpec = SANDBOX_PRESETS[sandboxPreset].links;
    } else if (labSlug) {
      activeLab = getLab(labSlug);
      if (!activeLab) {
        return NextResponse.json({ error: `Lab ${labSlug} not found` }, { status: 404 });
      }
      devicesSpec = activeLab.devices;
      linksSpec = activeLab.links;
    } else {
      return NextResponse.json({ error: "labSlug or sandboxPreset is required" }, { status: 400 });
    }

    const client = getGNS3Client();
    const status = await client.checkStatus();
    if (!status.online) {
      return NextResponse.json(
        { error: `El servidor GNS3 está offline (${getHostMeta().baseUrl})`, online: false },
        { status: 503 }
      );
    }

    const projectName = `networkstudio-${targetSlug}`;
    const db = getDb();

    // 1. Manejo de acción "stop"
    if (action === "stop") {
      const projects = await client.getProjects();
      const existing = projects.find((p) => p.name === projectName);
      if (existing) {
        if (existing.status !== "opened") {
          await client.openProject(existing.project_id);
        }
        await client.stopProject(existing.project_id);
        db.prepare(
          "UPDATE gns3_sessions SET status = 'stopped', updated_at = CURRENT_TIMESTAMP WHERE lab_slug = ?"
        ).run(targetSlug);
      }
      return NextResponse.json({
        success: true,
        action: "stopped",
        projectName,
      });
    }

    // 1.5 Manejo de acción "apply_initial" (inyectar IPs base / initialConfigs via Telnet)
    if (action === "apply_initial") {
      if (!activeLab) {
        return NextResponse.json({ error: "Solo disponible para laboratorios del currículo" }, { status: 400 });
      }
      const projects = await client.getProjects();
      const existing = projects.find((p) => p.name === projectName);
      if (!existing) {
        return NextResponse.json({ error: "Inicia el laboratorio en GNS3 primero" }, { status: 400 });
      }
      if (existing.status !== "opened") {
        await client.openProject(existing.project_id);
      }
      const activeNodes = await client.getProjectNodes(existing.project_id);
      const { hostname } = getHostMeta();
      const applied = await applyBaseLabConfigs(hostname, activeLab, activeNodes);
      return NextResponse.json({
        success: true,
        action: "apply_initial",
        applied,
      });
    }

    // 2. Manejo de acción "reset" (borrar y recrear)
    if (action === "reset") {
      const projects = await client.getProjects();
      const existing = projects.find((p) => p.name === projectName);
      if (existing) {
        try {
          if (existing.status === "opened") {
            await client.stopProject(existing.project_id);
          }
          await client.deleteProject(existing.project_id);
        } catch (e) {
          console.error("Error resetting project:", e);
        }
      }
    }

    // 3. Crear o abrir proyecto
    const project = await client.createProject(projectName);
    const projectId = project.project_id;

    const templates = await client.getTemplates();

    // Auto-reparar plantillas QEMU si tuvieran hda_disk_interface === "none"
    for (const t of templates) {
      if (t.template_type === "qemu" && (t as any).hda_disk_interface === "none") {
        try {
          await client.updateTemplate(t.template_id, {
            hda_disk_interface: "virtio",
            console_type: "telnet",
          });
        } catch {}
      }
    }

    let existingNodes = await client.getProjectNodes(projectId);
    const nodeByName: Record<string, GNS3Node> = {};
    for (const n of existingNodes) {
      // Auto-reparar nodos QEMU antiguos creados con hda_disk_interface="none"
      if (n.node_type === "qemu" && n.properties?.hda_disk_interface === "none") {
        try {
          if (n.status === "started") {
            await client.stopNode(projectId, n.node_id);
          }
          const fixed = await client.updateNode(projectId, n.node_id, {
            properties: { ...n.properties, hda_disk_interface: "virtio" },
          });
          nodeByName[n.name] = fixed;
          continue;
        } catch (fixErr) {
          console.warn(`Could not auto-fix hda_disk_interface for ${n.name}:`, fixErr);
        }
      }
      nodeByName[n.name] = n;
    }

    // Crear nodos faltantes
    for (const dev of devicesSpec) {
      if (nodeByName[dev.name]) continue;
      const targetTemplate = resolveTemplate(dev.template, templates);
      if (!targetTemplate) {
        throw new Error(`No se encontró plantilla GNS3 para ${dev.name} (${dev.template})`);
      }
      const created = await client.createNode(
        projectId,
        dev.name,
        targetTemplate.template_id,
        dev.x,
        dev.y
      );
      nodeByName[dev.name] = created;
    }

    // Verificar y crear enlaces faltantes usando mapeo real de ports[]
    const existingLinks = await client.getProjectLinks(projectId);

    for (const link of linksSpec) {
      const nodeA = nodeByName[link.a];
      const nodeB = nodeByName[link.b];
      if (!nodeA || !nodeB) continue;

      const pA = resolvePort(nodeA, link.aPort);
      const pB = resolvePort(nodeB, link.bPort);

      // Si ya existe un enlace exacto en los mismos puertos, omitir
      const exactExists = existingLinks.some((lk: any) => {
        const nodes = lk.nodes || [];
        return (
          nodes.some((n: any) => n.node_id === nodeA.node_id && n.adapter_number === pA.adapter && n.port_number === pA.port) &&
          nodes.some((n: any) => n.node_id === nodeB.node_id && n.adapter_number === pB.adapter && n.port_number === pB.port)
        );
      });

      if (!exactExists) {
        try {
          await client.createLink(
            projectId,
            nodeA.node_id,
            pA.adapter,
            pA.port,
            nodeB.node_id,
            pB.adapter,
            pB.port
          );
        } catch (linkErr) {
          console.error(`Link error between ${link.a} and ${link.b}:`, linkErr);
        }
      }
    }

    // Iniciar nodos
    await client.startProject(projectId);

    // Obtener nodos y enlaces actualizados con sus puertos de consola
    const [activeNodes, updatedLinks] = await Promise.all([
      client.getProjectNodes(projectId),
      client.getProjectLinks(projectId),
    ]);
    const { baseUrl, hostname } = getHostMeta();
    const devicesOutput = mapNodesOutput(activeNodes, projectId, updatedLinks);

    // Registrar sesión en SQLite (columnas exactas de lib/db.ts)
    db.prepare(`
      INSERT INTO gns3_sessions (lab_slug, project_id, project_name, status, nodes_info, updated_at)
      VALUES (?, ?, ?, 'started', ?, CURRENT_TIMESTAMP)
      ON CONFLICT(lab_slug) DO UPDATE SET
        project_id = excluded.project_id,
        project_name = excluded.project_name,
        status = 'started',
        nodes_info = excluded.nodes_info,
        updated_at = CURRENT_TIMESTAMP
    `).run(targetSlug, projectId, projectName, JSON.stringify(devicesOutput));

    return NextResponse.json({
      success: true,
      action: "started",
      projectId,
      projectName,
      gns3Host: hostname,
      webProjectUrl: `${baseUrl}/static/web-ui/server/1/project/${projectId}`,
      devices: devicesOutput,
      links: mapLinksOutput(updatedLinks, activeNodes),
    });
  } catch (err: any) {
    console.error("GNS3 deploy error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to deploy lab" },
      { status: 500 }
    );
  }
}

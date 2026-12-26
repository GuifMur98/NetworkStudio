import type { GNS3Node, GNS3Template } from "@/lib/gns3-client";

export interface CatalogTemplateItem {
  templateId: string;
  name: string;
  templateType: string;
  category: "router" | "switch" | "firewall" | "guest";
  builtin: boolean;
  available: boolean;
  missingReason?: string;
  diskImage?: string;
  hdaDiskInterface?: string;
  computeId?: string;
  adapters: number;
  ram?: number;
  consoleType?: string;
  defaultNameFormat: string;
  symbol?: string;
}

export interface UnregisteredImageItem {
  filename: string;
  filesizeMb: number;
  emulator: "qemu" | "iou" | "dynamips" | "docker";
  computeId?: string;
  suggestedName: string;
  suggestedCategory: "router" | "switch" | "firewall" | "guest";
  suggestedRam: number;
  suggestedAdapters: number;
  consoleType: "telnet" | "vnc";
  symbol: string;
}

export interface MappedNodePort {
  logicalIndex: number;
  adapterNumber: number;
  portNumber: number;
  name: string;
  shortName: string;
  linkType?: string;
  linkId?: string;
  linkSuspended?: boolean;
  peerNodeName?: string;
  peerPortName?: string;
}

function normalizeCategory(rawCat?: string, name = "", tType = ""): CatalogTemplateItem["category"] {
  const c = (rawCat || "").toLowerCase();
  if (c === "router" || c === "switch" || c === "firewall" || c === "guest") return c;
  const n = `${name} ${tType}`.toLowerCase();
  if (n.includes("switch") || n.includes("hub") || n.includes("l2") || n.includes("cat9") || n.includes("nexus")) {
    return "switch";
  }
  if (n.includes("asa") || n.includes("forti") || n.includes("ftd") || n.includes("pfsense") || n.includes("firewall")) {
    return "firewall";
  }
  if (n.includes("router") || n.includes("l3") || n.includes("csr") || n.includes("c8000") || n.includes("veos") || n.includes("junos") || n.includes("chr") || n.includes("ne40")) {
    return "router";
  }
  return "guest";
}

function basename(filePath: string): string {
  const clean = (filePath || "").replace(/\\/g, "/");
  const idx = clean.lastIndexOf("/");
  return idx >= 0 ? clean.slice(idx + 1) : clean;
}

export function isHelperDiskFilename(filename: string): boolean {
  const f = filename.toLowerCase();
  return (
    f.startsWith("empty") ||
    f.startsWith("ovmf") ||
    f === "config.img" ||
    f === "virtioa.qcow2" ||
    f.endsWith(".fd")
  );
}

export function inferImagePreset(
  filename: string,
  emulator: "qemu" | "iou" | "dynamips" | "docker" = "qemu"
): Omit<UnregisteredImageItem, "filesizeMb" | "emulator" | "computeId"> {
  const lower = filename.toLowerCase();
  const baseNoExt = filename.replace(/\.(qcow2|img|vmdk|iso|bin|image)$/i, "");
  const cleanSlug = baseNoExt
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32);

  if (emulator === "iou") {
    const isL2 = lower.includes("l2") || lower.includes("switch");
    return {
      filename,
      suggestedName: cleanSlug || (isL2 ? "iou-l2" : "iou-l3"),
      suggestedCategory: isL2 ? "switch" : "router",
      suggestedRam: 256,
      suggestedAdapters: 4,
      consoleType: "telnet",
      symbol: isL2 ? ":/symbols/ethernet_switch.svg" : ":/symbols/router.svg",
    };
  }

  if (emulator === "dynamips") {
    return {
      filename,
      suggestedName: cleanSlug || "ios-dynamips",
      suggestedCategory: "router",
      suggestedRam: lower.includes("7200") ? 512 : 256,
      suggestedAdapters: 4,
      consoleType: "telnet",
      symbol: ":/symbols/router.svg",
    };
  }

  if (emulator === "docker") {
    return {
      filename,
      suggestedName: cleanSlug || "docker-node",
      suggestedCategory: "guest",
      suggestedRam: 512,
      suggestedAdapters: 1,
      consoleType: "telnet",
      symbol: ":/symbols/docker_guest.svg",
    };
  }

  if (lower.includes("vios_l2") || lower.includes("viosl2")) {
    return { filename, suggestedName: "vios-l2", suggestedCategory: "switch", suggestedRam: 1024, suggestedAdapters: 8, consoleType: "telnet", symbol: ":/symbols/ethernet_switch.svg" };
  }
  if (lower.includes("vios-adventerprise")) {
    return { filename, suggestedName: "vios-l3", suggestedCategory: "router", suggestedRam: 1024, suggestedAdapters: 4, consoleType: "telnet", symbol: ":/symbols/router.svg" };
  }
  if (lower.includes("csr1000v") || lower.includes("c8000v")) {
    return { filename, suggestedName: lower.includes("c8000") ? "cisco-c8000v" : "cisco-csr1000v", suggestedCategory: "router", suggestedRam: 4096, suggestedAdapters: 4, consoleType: "telnet", symbol: ":/symbols/router.svg" };
  }
  if (lower.includes("ise")) {
    return { filename, suggestedName: cleanSlug || "cisco-ise", suggestedCategory: "firewall", suggestedRam: 8192, suggestedAdapters: 4, consoleType: "telnet", symbol: ":/symbols/server.svg" };
  }
  if (lower.includes("fmg") || lower.includes("fortimanager")) {
    return { filename, suggestedName: "fortimanager", suggestedCategory: "firewall", suggestedRam: 4096, suggestedAdapters: 4, consoleType: "telnet", symbol: ":/symbols/firewall.svg" };
  }
  if (lower.includes("faz") || lower.includes("fortianalyzer")) {
    return { filename, suggestedName: "fortianalyzer", suggestedCategory: "firewall", suggestedRam: 4096, suggestedAdapters: 4, consoleType: "telnet", symbol: ":/symbols/firewall.svg" };
  }
  if (lower.includes("cat9kv") || lower.includes("nexus") || lower.includes("titanium") || lower.includes("vjunos-switch") || lower.includes("ce6800")) {
    return { filename, suggestedName: cleanSlug || "l2-switch", suggestedCategory: "switch", suggestedRam: 4096, suggestedAdapters: 8, consoleType: "telnet", symbol: ":/symbols/ethernet_switch.svg" };
  }
  if (lower.includes("veos") || lower.includes("vjunos-router") || lower.includes("chr-") || lower.includes("ne40") || lower.includes("viptela")) {
    return { filename, suggestedName: cleanSlug || "router", suggestedCategory: "router", suggestedRam: lower.includes("chr") ? 256 : 2048, suggestedAdapters: 4, consoleType: "telnet", symbol: ":/symbols/router.svg" };
  }
  if (lower.includes("fgt") || lower.includes("forti")) {
    return { filename, suggestedName: "fortigate", suggestedCategory: "firewall", suggestedRam: 2048, suggestedAdapters: 4, consoleType: "telnet", symbol: ":/symbols/firewall.svg" };
  }
  if (lower.includes("ftd")) {
    return { filename, suggestedName: cleanSlug || "cisco-ftd", suggestedCategory: "firewall", suggestedRam: 8192, suggestedAdapters: 4, consoleType: "telnet", symbol: ":/symbols/firewall.svg" };
  }
  if (lower.includes("fmc")) {
    return { filename, suggestedName: cleanSlug || "cisco-fmc", suggestedCategory: "firewall", suggestedRam: 8192, suggestedAdapters: 2, consoleType: "telnet", symbol: ":/symbols/server.svg" };
  }
  if (lower.includes("pfsense")) {
    return { filename, suggestedName: cleanSlug || "pfsense", suggestedCategory: "firewall", suggestedRam: 1024, suggestedAdapters: 4, consoleType: "telnet", symbol: ":/symbols/firewall.svg" };
  }
  if (lower.includes("vwlc") || lower.includes("wlc")) {
    return { filename, suggestedName: cleanSlug || "vwlc", suggestedCategory: "guest", suggestedRam: 2048, suggestedAdapters: 2, consoleType: "telnet", symbol: ":/symbols/wireless_router.svg" };
  }
  if (lower.includes("asav")) {
    return { filename, suggestedName: "asav", suggestedCategory: "firewall", suggestedRam: 2048, suggestedAdapters: 4, consoleType: "telnet", symbol: ":/symbols/firewall.svg" };
  }
  if (lower.includes("ubuntu-wireless") || lower.includes("noble") || lower.includes("ubuntu") || lower.includes("kali")) {
    return { filename, suggestedName: cleanSlug || "noble-linux", suggestedCategory: "guest", suggestedRam: 1024, suggestedAdapters: 2, consoleType: "telnet", symbol: ":/symbols/server.svg" };
  }
  if (lower.includes("win") || lower.includes("desktop")) {
    return { filename, suggestedName: cleanSlug || "desktop-vm", suggestedCategory: "guest", suggestedRam: 2048, suggestedAdapters: 1, consoleType: "vnc", symbol: ":/symbols/qemu_guest.svg" };
  }
  return { filename, suggestedName: cleanSlug || "linux-guest", suggestedCategory: "guest", suggestedRam: 1024, suggestedAdapters: 2, consoleType: "telnet", symbol: ":/symbols/server.svg" };
}

export function evaluateTemplatesCatalog(
  templates: GNS3Template[],
  qemuImages: { filename: string; filesize?: number; computeId?: string }[],
  otherImages: {
    emulator: "iou" | "dynamips" | "docker";
    filenames: string[];
    items?: { filename: string; filesize?: number; computeId?: string }[];
  }[] = []
): {
  catalog: CatalogTemplateItem[];
  unregisteredImages: UnregisteredImageItem[];
} {
  const qemuSet = new Set(qemuImages.map((i) => basename(i.filename).toLowerCase()));
  const otherSetMap = new Map<string, Set<string>>();
  for (const grp of otherImages) {
    const names = grp.items ? grp.items.map((x) => x.filename) : grp.filenames;
    otherSetMap.set(
      grp.emulator.toLowerCase(),
      new Set(names.map((f) => basename(f).toLowerCase()))
    );
  }

  const registeredDisks = new Set<string>();

  const catalog: CatalogTemplateItem[] = templates.map((tpl: any) => {
    const tType = (tpl.template_type || "qemu").toLowerCase();
    const isBuiltin =
      !!tpl.builtin ||
      ["cloud", "nat", "vpcs", "ethernet_switch", "ethernet_hub", "frame_relay_switch", "atm_switch"].includes(tType);
    const disk =
      tpl.hda_disk_image ||
      tpl.hdb_disk_image ||
      tpl.cdrom_image ||
      tpl.image ||
      tpl.path ||
      "";
    const diskBase = basename(disk).toLowerCase();
    if (diskBase) registeredDisks.add(diskBase);

    let available = true;
    let missingReason: string | undefined;

    if (!isBuiltin) {
      if (tType === "qemu") {
        if (!diskBase) {
          available = false;
          missingReason = "Plantilla sin disco asignado";
        } else if (qemuSet.size > 0 && !qemuSet.has(diskBase)) {
          available = false;
          missingReason = `Falta archivo en GNS3: ${basename(disk)}`;
        }
      } else {
        const emuSet = otherSetMap.get(tType);
        if (emuSet && emuSet.size > 0 && diskBase && !emuSet.has(diskBase)) {
          available = false;
          missingReason = `Imagen faltante (${tType}): ${basename(disk)}`;
        }
      }
    }

    return {
      templateId: tpl.template_id,
      name: tpl.name,
      templateType: tpl.template_type,
      category: normalizeCategory(tpl.category, `${tpl.name} ${diskBase}`, tpl.template_type),
      builtin: isBuiltin,
      available,
      missingReason,
      diskImage: disk ? basename(disk) : undefined,
      hdaDiskInterface: tpl.hda_disk_interface || undefined,
      computeId: tpl.compute_id || undefined,
      adapters: typeof tpl.adapters === "number" ? tpl.adapters : isBuiltin ? 8 : 1,
      ram: tpl.ram,
      consoleType: tpl.console_type,
      defaultNameFormat: tpl.default_name_format || "{name}-{0}",
      symbol: tpl.symbol,
    };
  });

  // Ordenar: disponibles primero, por categoría lógica
  const catRank: Record<string, number> = { router: 0, switch: 1, firewall: 2, guest: 3 };
  catalog.sort((a, b) => {
    if (a.available !== b.available) return a.available ? -1 : 1;
    if (a.builtin !== b.builtin) return a.builtin ? 1 : -1;
    return (catRank[a.category] ?? 9) - (catRank[b.category] ?? 9) || a.name.localeCompare(b.name);
  });

  const unregisteredImages: UnregisteredImageItem[] = [];

  for (const img of qemuImages) {
    const base = basename(img.filename);
    const low = base.toLowerCase();
    if (isHelperDiskFilename(low) || registeredDisks.has(low)) continue;
    const preset = inferImagePreset(base, "qemu");
    unregisteredImages.push({
      ...preset,
      filesizeMb: Math.round(((img.filesize || 0) / (1024 * 1024)) * 10) / 10,
      emulator: "qemu",
      computeId: img.computeId || "local",
    });
  }

  for (const grp of otherImages) {
    const list = grp.items || grp.filenames.map((f) => ({ filename: f, filesize: 0 }));
    for (const img of list) {
      const base = basename(img.filename);
      const low = base.toLowerCase();
      if (!base || registeredDisks.has(low)) continue;
      const preset = inferImagePreset(base, grp.emulator);
      unregisteredImages.push({
        ...preset,
        filesizeMb: Math.round(((img.filesize || 0) / (1024 * 1024)) * 10) / 10,
        emulator: grp.emulator,
        computeId: (img as any).computeId || "local",
      });
    }
  }

  unregisteredImages.sort(
    (a, b) => a.suggestedCategory.localeCompare(b.suggestedCategory) || a.filename.localeCompare(b.filename)
  );

  return { catalog, unregisteredImages };
}

export function resolveNodePortLabel(
  node: GNS3Node | undefined,
  adapterNumber: number,
  portNumber: number,
  fallbackText?: string
): string {
  if (node && Array.isArray(node.ports)) {
    const found = node.ports.find(
      (p) => p.adapter_number === adapterNumber && p.port_number === portNumber
    );
    if (found) {
      return found.name || found.short_name || fallbackText || `e${adapterNumber}/${portNumber}`;
    }
  }
  return fallbackText || `e${adapterNumber}/${portNumber}`;
}

export function mapNodePortsWithLinks(
  node: GNS3Node,
  links: any[],
  nodeNameById: Map<string, string>,
  nodeById?: Map<string, GNS3Node>
): MappedNodePort[] {
  const linkLookup = new Map<
    string,
    { linkId: string; linkSuspended: boolean; peerNodeName: string; peerPortName: string }
  >();

  for (const lk of links || []) {
    if (!Array.isArray(lk.nodes) || lk.nodes.length < 2) continue;
    const [a, b] = lk.nodes;
    if (a.node_id === node.node_id) {
      const peerNode = nodeById?.get(b.node_id);
      linkLookup.set(`${a.adapter_number}:${a.port_number}`, {
        linkId: lk.link_id,
        linkSuspended: !!lk.suspend,
        peerNodeName: nodeNameById.get(b.node_id) || peerNode?.name || b.node_id,
        peerPortName: resolveNodePortLabel(peerNode, b.adapter_number, b.port_number, b.label?.text),
      });
    } else if (b.node_id === node.node_id) {
      const peerNode = nodeById?.get(a.node_id);
      linkLookup.set(`${b.adapter_number}:${b.port_number}`, {
        linkId: lk.link_id,
        linkSuspended: !!lk.suspend,
        peerNodeName: nodeNameById.get(a.node_id) || peerNode?.name || a.node_id,
        peerPortName: resolveNodePortLabel(peerNode, a.adapter_number, a.port_number, a.label?.text),
      });
    }
  }

  const rawPorts = Array.isArray(node.ports) ? node.ports : [];
  return rawPorts.map((p, idx) => {
    const conn = linkLookup.get(`${p.adapter_number}:${p.port_number}`);
    const realName = p.name || p.short_name || `Port ${idx}`;
    const realShort = p.short_name || p.name || `p${idx}`;
    return {
      logicalIndex: idx,
      adapterNumber: p.adapter_number,
      portNumber: p.port_number,
      name: realName,
      shortName: realShort,
      linkType: p.link_type,
      linkId: conn?.linkId,
      linkSuspended: conn?.linkSuspended,
      peerNodeName: conn?.peerNodeName,
      peerPortName: conn?.peerPortName,
    };
  });
}

export function hasLinkPortConflict(
  links: { nodes?: { node_id: string; adapter_number: number; port_number: number }[] }[],
  nodeAId: string,
  adapterA: number,
  portA: number,
  nodeBId: string,
  adapterB: number,
  portB: number
): string | null {
  if (nodeAId === nodeBId) {
    return "No se puede conectar un dispositivo consigo mismo.";
  }
  for (const lk of links) {
    for (const end of lk.nodes || []) {
      if (end.node_id === nodeAId && end.adapter_number === adapterA && end.port_number === portA) {
        return "El puerto de origen seleccionado ya está conectado.";
      }
      if (end.node_id === nodeBId && end.adapter_number === adapterB && end.port_number === portB) {
        return "El puerto de destino seleccionado ya está conectado.";
      }
    }
  }
  return null;
}

export function resolveGns3Template(
  devTemplate: string,
  templates: GNS3Template[]
): GNS3Template | undefined {
  const tKey = (devTemplate || "").toLowerCase().replace(/\s+/g, " ").trim();
  if (!tKey) return undefined;
  const normalizedKey = tKey.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  const normName = (name: string) => (name || "").toLowerCase().replace(/\s+/g, " ").trim();

  const exact = templates.find((t) => normName(t.name) === tKey);
  if (exact) return exact;

  const normalizedExact = templates.find((t) => normName(t.name) === normalizedKey);
  if (normalizedExact) return normalizedExact;

  const builtinTypeAliases: Record<string, string> = {
    ethernet_hub: "ethernet_hub",
    "ethernet hub": "ethernet_hub",
    hub: "ethernet_hub",
    ethernet_switch: "ethernet_switch",
    "ethernet switch": "ethernet_switch",
    cloud: "cloud",
    nat: "nat",
    vpcs: "vpcs",
    frame_relay_switch: "frame_relay_switch",
    "frame relay switch": "frame_relay_switch",
    atm_switch: "atm_switch",
    "atm switch": "atm_switch",
  };
  const mappedBuiltinType = builtinTypeAliases[tKey] || builtinTypeAliases[normalizedKey];
  if (mappedBuiltinType) {
    const byBuiltinType = templates.find(
      (t) => (t.template_type || "").toLowerCase() === mappedBuiltinType
    );
    if (byBuiltinType) return byBuiltinType;
  }

  const allowFuzzy = tKey.length >= 2 || normalizedKey.length >= 2;
  const matched = templates.find((t) => {
    const n = normName(t.name);
    const disk = String(t.hda_disk_image || "").toLowerCase();
    return (
      (allowFuzzy && n.includes(tKey)) ||
      (allowFuzzy && normalizedKey !== tKey && n.includes(normalizedKey)) ||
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
    return templates.find((t) => normName(t.name).includes("linux"));
  }
  return undefined;
}

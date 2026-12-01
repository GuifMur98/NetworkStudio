import { GNS3Client, getGNS3Client } from "@/lib/gns3-client";

export interface TargetTemplateSpec {
  name: string;
  template_type: "qemu";
  compute_id: "local";
  hda_disk_image: string;
  hda_disk_interface: "virtio";
  console_type: "telnet";
  adapter_type: "e1000";
  ram: number;
  adapters: number;
  category: "router" | "switch" | "firewall" | "guest";
  symbol: string;
  qemu_path: string;
}

export const REQUIRED_QEMU_TEMPLATES: TargetTemplateSpec[] = [
  {
    name: "vios-l3",
    template_type: "qemu",
    compute_id: "local",
    hda_disk_image: "vios-adventerprisek9-m.spa.159-3.m12.qcow2",
    hda_disk_interface: "virtio",
    console_type: "telnet",
    adapter_type: "e1000",
    ram: 1024,
    adapters: 4,
    category: "router",
    symbol: ":/symbols/router.svg",
    qemu_path: "/usr/bin/qemu-system-x86_64",
  },
  {
    name: "vios-l2",
    template_type: "qemu",
    compute_id: "local",
    hda_disk_image: "vios_l2-adventerprisek9-m.ssa.high_iron_20200929.qcow2",
    hda_disk_interface: "virtio",
    console_type: "telnet",
    adapter_type: "e1000",
    ram: 1024,
    adapters: 8,
    category: "switch",
    symbol: ":/symbols/ethernet_switch.svg",
    qemu_path: "/usr/bin/qemu-system-x86_64",
  },
  {
    name: "asav",
    template_type: "qemu",
    compute_id: "local",
    hda_disk_image: "asav9-24-1.qcow2",
    hda_disk_interface: "virtio",
    console_type: "telnet",
    adapter_type: "e1000",
    ram: 2048,
    adapters: 4,
    category: "firewall",
    symbol: ":/symbols/firewall.svg",
    qemu_path: "/usr/bin/qemu-system-x86_64",
  },
  {
    name: "fortigate",
    template_type: "qemu",
    compute_id: "local",
    hda_disk_image: "FGT_VM64_KVM-v7.2.4.F-build1396-FORTINET.out.kvm.qcow2",
    hda_disk_interface: "virtio",
    console_type: "telnet",
    adapter_type: "e1000",
    ram: 2048,
    adapters: 4,
    category: "firewall",
    symbol: ":/symbols/firewall.svg",
    qemu_path: "/usr/bin/qemu-system-x86_64",
  },
  {
    name: "noble-linux",
    template_type: "qemu",
    compute_id: "local",
    hda_disk_image: "noble-server-cloudimg-amd64.img",
    hda_disk_interface: "virtio",
    console_type: "telnet",
    adapter_type: "e1000",
    ram: 1024,
    adapters: 1,
    category: "guest",
    symbol: ":/symbols/server.svg",
    qemu_path: "/usr/bin/qemu-system-x86_64",
  },
];

export interface TemplateProvisionResult {
  name: string;
  action: "ok" | "repaired" | "created" | "error";
  imagePresent: boolean;
  diskImage: string;
  detail?: string;
}

export async function provisionAndVerifyGns3Templates(
  customClient?: GNS3Client,
  applyRepairs = true
): Promise<{
  online: boolean;
  version?: string;
  results: TemplateProvisionResult[];
  error?: string;
}> {
  const client = customClient || getGNS3Client();
  const status = await client.checkStatus();
  if (!status.online) {
    return {
      online: false,
      results: [],
      error: status.error || "No se pudo conectar con GNS3",
    };
  }

  const [templates, qemuImages] = await Promise.all([
    client.getTemplates(),
    client.getQemuImages().catch(() => []),
  ]);

  const existingByName = new Map<string, any>();
  for (const t of templates) {
    existingByName.set(t.name.toLowerCase(), t);
  }
  const imageNames = new Set(qemuImages.map((img) => img.filename.toLowerCase()));

  const results: TemplateProvisionResult[] = [];

  for (const spec of REQUIRED_QEMU_TEMPLATES) {
    const existing = existingByName.get(spec.name.toLowerCase());
    const imagePresent =
      imageNames.size === 0 ? true : imageNames.has(spec.hda_disk_image.toLowerCase());

    if (existing) {
      const needsFix =
        existing.hda_disk_interface === "none" || existing.console_type !== "telnet";
      if (needsFix && applyRepairs) {
        try {
          await client.updateTemplate(existing.template_id, {
            hda_disk_interface: spec.hda_disk_interface,
            console_type: "telnet",
          });
          results.push({
            name: spec.name,
            action: "repaired",
            imagePresent,
            diskImage: existing.hda_disk_image || spec.hda_disk_image,
            detail: "Actualizada a virtio + telnet",
          });
        } catch (err: any) {
          results.push({
            name: spec.name,
            action: "error",
            imagePresent,
            diskImage: spec.hda_disk_image,
            detail: err?.message || "No se pudo reparar",
          });
        }
      } else {
        results.push({
          name: spec.name,
          action: "ok",
          imagePresent,
          diskImage: existing.hda_disk_image || spec.hda_disk_image,
          detail: needsFix ? "Requiere reparación (virtio/telnet)" : "Configurada correctamente",
        });
      }
    } else if (applyRepairs) {
      try {
        await client.createTemplate(spec);
        results.push({
          name: spec.name,
          action: "created",
          imagePresent,
          diskImage: spec.hda_disk_image,
          detail: imagePresent
            ? "Plantilla creada automáticamente"
            : "Plantilla creada (falta subir archivo de disco al servidor GNS3)",
        });
      } catch (err: any) {
        results.push({
          name: spec.name,
          action: "error",
          imagePresent,
          diskImage: spec.hda_disk_image,
          detail: err?.message || "Error al crear plantilla",
        });
      }
    } else {
      results.push({
        name: spec.name,
        action: "error",
        imagePresent,
        diskImage: spec.hda_disk_image,
        detail: "Plantilla no registrada en GNS3",
      });
    }
  }

  return {
    online: true,
    version: status.version,
    results,
  };
}

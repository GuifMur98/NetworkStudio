import { NextResponse } from "next/server";
import { getGNS3Client } from "@/lib/gns3-client";
import { evaluateTemplatesCatalog, inferImagePreset } from "@/lib/gns3-catalog";
import { isValidGns3Id, parseJsonBody, sanitizeUploadFilename } from "@/lib/api-validation";

export const dynamic = "force-dynamic";

function buildTemplatePayload(params: {
  filename: string;
  emulator: "qemu" | "iou" | "dynamips" | "docker";
  computeId: string;
  name?: string;
  category?: string;
  ram?: number;
  adapters?: number;
  consoleType?: string;
  symbol?: string;
}) {
  const inferred = inferImagePreset(params.filename, params.emulator);
  const tplName = params.name?.trim() || inferred.suggestedName;
  const tplCat = params.category || inferred.suggestedCategory;
  const tplRam = typeof params.ram === "number" && params.ram >= 64 ? params.ram : inferred.suggestedRam;
  const tplAdapters =
    typeof params.adapters === "number" && params.adapters >= 1
      ? Math.min(32, params.adapters)
      : inferred.suggestedAdapters;
  const tplConsole = params.consoleType || inferred.consoleType;
  const tplSymbol = params.symbol || inferred.symbol;

  if (params.emulator === "iou") {
    return {
      name: tplName,
      template_type: "iou",
      compute_id: params.computeId,
      path: params.filename,
      ethernet_adapters: Math.max(2, Math.min(16, tplAdapters)),
      serial_adapters: 0,
      ram: tplRam,
      nvram: 128,
      use_default_iou_values: true,
      console_type: tplConsole === "none" ? "none" : "telnet",
      category: tplCat,
      symbol: tplSymbol,
    };
  }

  if (params.emulator === "dynamips") {
    const is7200 = params.filename.toLowerCase().includes("7200");
    return {
      name: tplName,
      template_type: "dynamips",
      compute_id: params.computeId,
      image: params.filename,
      platform: is7200 ? "c7200" : "c3725",
      ram: tplRam,
      nvram: 256,
      console_type: "telnet",
      category: tplCat,
      symbol: tplSymbol,
    };
  }

  if (params.emulator === "docker") {
    return {
      name: tplName,
      template_type: "docker",
      compute_id: params.computeId,
      image: params.filename,
      adapters: Math.max(1, Math.min(16, tplAdapters)),
      console_type: "telnet",
      category: tplCat,
      symbol: tplSymbol,
    };
  }

  // Default: QEMU
  const isIso = params.filename.toLowerCase().endsWith(".iso");
  return {
    name: tplName,
    template_type: "qemu",
    compute_id: params.computeId,
    ...(isIso
      ? { cdrom_image: params.filename, boot_priority: "dc" }
      : { hda_disk_image: params.filename, hda_disk_interface: "virtio" }),
    console_type: tplConsole,
    adapter_type: "e1000",
    ram: tplRam,
    adapters: tplAdapters,
    category: tplCat,
    symbol: tplSymbol,
    qemu_path: "/usr/bin/qemu-system-x86_64",
  };
}

export async function GET() {
  try {
    const client = getGNS3Client();
    const status = await client.checkStatus();
    if (!status.online) {
      return NextResponse.json({
        online: false,
        error: status.error || "Servidor GNS3 no accesible",
        catalog: [],
        unregisteredImages: [],
      });
    }

    const [templates, rawComputes] = await Promise.all([
      client.getTemplates(),
      client.getComputes().catch(() => [{ compute_id: "local", connected: true }]),
    ]);

    const computeIds = Array.from(
      new Set(
        (Array.isArray(rawComputes) && rawComputes.length > 0 ? rawComputes : [{ compute_id: "local" }])
          .filter((c: any) => c.connected !== false)
          .map((c: any) => String(c.compute_id || "local"))
      )
    );
    if (!computeIds.includes("local")) computeIds.unshift("local");

    const qemuAll: { filename: string; filesize?: number; computeId: string }[] = [];
    const iouAll: { filename: string; filesize?: number; computeId: string }[] = [];
    const dynAll: { filename: string; filesize?: number; computeId: string }[] = [];
    const dockerAll: { filename: string; filesize?: number; computeId: string }[] = [];

    await Promise.all(
      computeIds.map(async (cid) => {
        const [q, i, d, dk] = await Promise.all([
          client.getEmulatorImages("qemu", cid),
          client.getEmulatorImages("iou", cid),
          client.getEmulatorImages("dynamips", cid),
          client.getEmulatorImages("docker", cid),
        ]);
        qemuAll.push(...q);
        iouAll.push(...i);
        dynAll.push(...d);
        dockerAll.push(...dk);
      })
    );

    const { catalog, unregisteredImages } = evaluateTemplatesCatalog(templates, qemuAll, [
      { emulator: "iou", filenames: iouAll.map((x) => x.filename), items: iouAll },
      { emulator: "dynamips", filenames: dynAll.map((x) => x.filename), items: dynAll },
      { emulator: "docker", filenames: dockerAll.map((x) => x.filename), items: dockerAll },
    ]);

    return NextResponse.json({
      online: true,
      version: status.version,
      computesCount: rawComputes.length,
      qemuImagesCount: qemuAll.length,
      iouImagesCount: iouAll.length,
      dynamipsImagesCount: dynAll.length,
      dockerImagesCount: dockerAll.length,
      catalog,
      unregisteredImages,
    });
  } catch (err: any) {
    return NextResponse.json(
      { online: false, error: err.message, catalog: [], unregisteredImages: [] },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const client = getGNS3Client();
    const contentType = req.headers.get("content-type") || "";

    // Subida directa de archivo de imagen (QEMU / IOU / Dynamips) hacia GNS3
    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      const file = form.get("file");
      const emulatorRaw = String(form.get("emulator") || "qemu").toLowerCase();
      const emulator =
        emulatorRaw === "iou" || emulatorRaw === "dynamips" ? emulatorRaw : ("qemu" as const);
      const computeId = String(form.get("computeId") || "local");
      const autoRegister = String(form.get("autoRegister") || "1") !== "0";

      if (!(file instanceof File)) {
        return NextResponse.json({ error: "Archivo de imagen requerido" }, { status: 400 });
      }
      if (!isValidGns3Id(computeId)) {
        return NextResponse.json({ error: "computeId inválido" }, { status: 400 });
      }
      const cleanName = sanitizeUploadFilename(file.name);
      if (!cleanName.ok) {
        return NextResponse.json({ error: cleanName.error }, { status: 400 });
      }
      const MAX_IMAGE_UPLOAD_BYTES = 1500 * 1024 * 1024;
      if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
        return NextResponse.json(
          {
            error: `La imagen supera el límite de subida HTTP de 1.5 GB (${(file.size / 1024 ** 3).toFixed(2)} GB). Cópiala directamente en el servidor GNS3.`,
          },
          { status: 413 }
        );
      }
      const bytes = Buffer.from(await file.arrayBuffer());
      await client.uploadEmulatorImage(emulator, cleanName.filename, bytes, computeId);

      let template = null;
      if (autoRegister) {
        const payload = buildTemplatePayload({
          filename: cleanName.filename,
          emulator,
          computeId,
        });
        template = await client.createTemplate(payload).catch(() => null);
      }
      return NextResponse.json({ success: true, filename: cleanName.filename, emulator, template });
    }

    const parsed = await parseJsonBody<Record<string, any>>(req);
    if (!parsed.ok) return parsed.response;
    const body = parsed.data;
    const action = body.action || "register";

    if (action === "update_template") {
      const { templateId } = body;
      if (!isValidGns3Id(templateId)) {
        return NextResponse.json({ error: "templateId inválido o faltante" }, { status: 400 });
      }
      const allowedPayload: Record<string, any> = {};
      if (typeof body.name === "string" && body.name.trim()) allowedPayload.name = body.name.trim();
      if (typeof body.category === "string" && body.category.trim()) allowedPayload.category = body.category.trim();
      if (typeof body.ram === "number" && Number.isFinite(body.ram)) allowedPayload.ram = Math.round(body.ram);
      if (typeof body.adapters === "number" && Number.isFinite(body.adapters)) allowedPayload.adapters = Math.round(body.adapters);
      if (typeof body.console_type === "string" && body.console_type.trim()) allowedPayload.console_type = body.console_type.trim();
      if (typeof body.symbol === "string" && body.symbol.trim()) allowedPayload.symbol = body.symbol.trim();
      if (typeof body.hda_disk_interface === "string" && body.hda_disk_interface.trim()) allowedPayload.hda_disk_interface = body.hda_disk_interface.trim();
      const updated = await client.updateTemplate(templateId, allowedPayload);
      return NextResponse.json({ success: true, template: updated });
    }

    if (action === "delete_template") {
      const { templateId } = body;
      if (!isValidGns3Id(templateId)) {
        return NextResponse.json({ error: "templateId inválido o faltante" }, { status: 400 });
      }
      await client.deleteTemplate(templateId);
      return NextResponse.json({ success: true });
    }

    if (action === "register_all") {
      const items = Array.isArray(body.images) ? body.images : [];
      if (items.length === 0) {
        return NextResponse.json({ error: "Lista de imágenes vacía" }, { status: 400 });
      }
      const created = [];
      const errors = [];
      for (const item of items) {
        try {
          const itemCid = item?.computeId || "local";
          if (!isValidGns3Id(itemCid) || typeof item?.filename !== "string" || !item.filename.trim()) {
            errors.push({ filename: String(item?.filename || ""), error: "Parámetros de imagen inválidos" });
            continue;
          }
          const payload = buildTemplatePayload({
            filename: item.filename,
            emulator: item.emulator || "qemu",
            computeId: itemCid,
            name: item.suggestedName,
            category: item.suggestedCategory,
            ram: item.suggestedRam,
            adapters: item.suggestedAdapters,
            consoleType: item.consoleType,
            symbol: item.symbol,
          });
          const tpl = await client.createTemplate(payload);
          created.push(tpl);
        } catch (err: any) {
          errors.push({ filename: item.filename, error: err.message });
        }
      }
      return NextResponse.json({ success: true, createdCount: created.length, errors });
    }

    // Registrar 1 imagen individual (QEMU / IOU / Dynamips / Docker)
    const {
      filename,
      emulator = "qemu",
      computeId = "local",
      name,
      category,
      ram,
      adapters,
      consoleType,
      symbol,
    } = body;

    if (!filename || typeof filename !== "string") {
      return NextResponse.json({ error: "Se requiere el nombre del archivo de imagen" }, { status: 400 });
    }
    if (!isValidGns3Id(computeId)) {
      return NextResponse.json({ error: "computeId inválido" }, { status: 400 });
    }

    const emu =
      emulator === "iou" || emulator === "dynamips" || emulator === "docker" ? emulator : "qemu";
    const images = await client.getEmulatorImages(emu, computeId);
    const exists = images.some((i) => i.filename.toLowerCase() === filename.toLowerCase());
    if (!exists) {
      return NextResponse.json(
        { error: `La imagen "${filename}" no existe en el directorio ${emu.toUpperCase()} de GNS3 (${computeId}).` },
        { status: 400 }
      );
    }

    const payload = buildTemplatePayload({
      filename,
      emulator: emu,
      computeId,
      name,
      category,
      ram,
      adapters,
      consoleType,
      symbol,
    });

    const created = await client.createTemplate(payload);
    return NextResponse.json({ success: true, template: created });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Error operando catálogo de GNS3" }, { status: 500 });
  }
}

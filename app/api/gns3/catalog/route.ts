import { NextResponse } from "next/server";
import { getGNS3Client } from "@/lib/gns3-client";
import { evaluateTemplatesCatalog, inferImagePreset } from "@/lib/gns3-catalog";

export const dynamic = "force-dynamic";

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

    const [templates, qemuImages, iouImages, dynamipsImages, computes] = await Promise.all([
      client.getTemplates(),
      client.getEmulatorImages("qemu"),
      client.getEmulatorImages("iou"),
      client.getEmulatorImages("dynamips"),
      client.getComputes().catch(() => []),
    ]);

    const { catalog, unregisteredImages } = evaluateTemplatesCatalog(templates, qemuImages, [
      { emulator: "iou", filenames: iouImages.map((x) => x.filename) },
      { emulator: "dynamips", filenames: dynamipsImages.map((x) => x.filename) },
    ]);

    return NextResponse.json({
      online: true,
      version: status.version,
      computesCount: computes.length,
      qemuImagesCount: qemuImages.length,
      catalog,
      unregisteredImages,
    });
  } catch (err: any) {
    return NextResponse.json({ online: false, error: err.message, catalog: [], unregisteredImages: [] }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      filename,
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

    const client = getGNS3Client();
    const qemuImages = await client.getEmulatorImages("qemu");
    const exists = qemuImages.some((i) => i.filename.toLowerCase() === filename.toLowerCase());
    if (!exists) {
      return NextResponse.json(
        { error: `La imagen "${filename}" no existe en el directorio QEMU de GNS3.` },
        { status: 400 }
      );
    }

    const inferred = inferImagePreset(filename);
    const tplName = (typeof name === "string" && name.trim()) ? name.trim() : inferred.suggestedName;
    const tplCat = category || inferred.suggestedCategory;
    const tplRam = typeof ram === "number" && ram >= 64 ? ram : inferred.suggestedRam;
    const tplAdapters = typeof adapters === "number" && adapters >= 1 ? Math.min(16, adapters) : inferred.suggestedAdapters;
    const tplConsole = consoleType === "vnc" ? "vnc" : inferred.consoleType;

    const created = await client.createTemplate({
      name: tplName,
      template_type: "qemu",
      compute_id: "local",
      hda_disk_image: filename,
      hda_disk_interface: "virtio",
      console_type: tplConsole,
      adapter_type: "e1000",
      ram: tplRam,
      adapters: tplAdapters,
      category: tplCat,
      symbol: symbol || inferred.symbol,
      qemu_path: "/usr/bin/qemu-system-x86_64",
    });

    return NextResponse.json({ success: true, template: created });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "No se pudo crear la plantilla en GNS3" }, { status: 500 });
  }
}

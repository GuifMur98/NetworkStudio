import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getGNS3Client } from "@/lib/gns3-client";
import { isSafeSlug } from "@/lib/security";
import { parseJsonBody } from "@/lib/api-validation";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = getDb();
    const rows = db
      .prepare(
        "SELECT id, slug, title, devices_json, links_json, created_at, updated_at FROM custom_topologies ORDER BY updated_at DESC"
      )
      .all() as any[];

    const topologies = rows.map((r) => ({
      id: r.id,
      slug: r.slug,
      title: r.title,
      devices: JSON.parse(r.devices_json || "[]"),
      links: JSON.parse(r.links_json || "[]"),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));

    let templates: { name: string; templateType: string; category: string }[] = [];
    try {
      const client = getGNS3Client();
      const status = await client.checkStatus();
      if (status.online) {
        const list = await client.getTemplates();
        templates = list.map((t) => ({
          name: t.name,
          templateType: t.template_type,
          category: t.category,
        }));
      }
    } catch {}

    return NextResponse.json({ topologies, templates });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const parsed = await parseJsonBody<Record<string, any>>(req);
    if (!parsed.ok) return parsed.response;
    const { slug, title, devices, links } = parsed.data;

    if (typeof title !== "string" || !title.trim() || !Array.isArray(devices) || devices.length === 0) {
      return NextResponse.json(
        { error: "Se requiere título y al menos un dispositivo" },
        { status: 400 }
      );
    }

    const cleanSlug =
      (typeof slug === "string" ? slug : title)
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 48) || `topo-${Date.now()}`;

    const db = getDb();
    db.prepare(`
      INSERT INTO custom_topologies (slug, title, devices_json, links_json, updated_at)
      VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(slug) DO UPDATE SET
        title = excluded.title,
        devices_json = excluded.devices_json,
        links_json = excluded.links_json,
        updated_at = CURRENT_TIMESTAMP
    `).run(cleanSlug, title.trim(), JSON.stringify(devices), JSON.stringify(links || []));

    return NextResponse.json({
      success: true,
      topology: {
        slug: cleanSlug,
        title: title.trim(),
        devices,
        links: links || [],
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const slug = searchParams.get("slug");
    if (!slug || !isSafeSlug(slug)) {
      return NextResponse.json({ error: "Valid slug required" }, { status: 400 });
    }
    const db = getDb();
    db.prepare("DELETE FROM custom_topologies WHERE slug = ?").run(slug);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

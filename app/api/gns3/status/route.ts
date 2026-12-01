import { NextResponse } from "next/server";
import { getGNS3Client } from "@/lib/gns3-client";
import { getGns3HostMeta } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET() {
  const host = getGns3HostMeta().baseUrl;
  try {
    const client = getGNS3Client();
    const status = await client.checkStatus();
    if (!status.online) {
      return NextResponse.json(
        {
          online: false,
          error: status.error || "GNS3 unreachable",
          host,
        },
        { status: 200 }
      );
    }

    const templates = await client.getTemplates();
    const projects = await client.getProjects();

    return NextResponse.json({
      online: true,
      version: status.version,
      host,
      templatesCount: templates.length,
      templates: templates.map((t) => ({ id: t.template_id, name: t.name, type: t.template_type })),
      projectsCount: projects.length,
    });
  } catch (err: any) {
    return NextResponse.json(
      {
        online: false,
        error: err.message,
        host,
      },
      { status: 200 }
    );
  }
}

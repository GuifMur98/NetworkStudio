import { NextResponse } from "next/server";
import { getLab, LabCheck } from "@/lib/content";
import { getDb } from "@/lib/db";
import { getGNS3Client } from "@/lib/gns3-client";
import { getGns3HostMeta } from "@/lib/settings";
import { runDeviceCommandsTelnet } from "@/lib/gns3-telnet";
import { isSafeSlug } from "@/lib/security";
import { parseJsonBody } from "@/lib/api-validation";

export const dynamic = "force-dynamic";

function getHostOnly() {
  return getGns3HostMeta().hostname;
}

export async function POST(req: Request) {
  try {
    const parsed = await parseJsonBody<Record<string, any>>(req);
    if (!parsed.ok) return parsed.response;
    const body = parsed.data;
    const labSlug = body.labSlug;
    const manualConfigs: Record<string, string> = body.manualConfigs || body.configs || {};

    if (typeof labSlug !== "string" || !isSafeSlug(labSlug)) {
      return NextResponse.json({ error: "Valid labSlug is required" }, { status: 400 });
    }

    const lab = getLab(labSlug);
    if (!lab) {
      return NextResponse.json({ error: `Lab ${labSlug} not found` }, { status: 404 });
    }

    const client = getGNS3Client();
    const gns3Host = getHostOnly();

    // Buscar proyecto y nodos activos en GNS3
    const liveNodes: Record<string, { console?: number; status: string }> = {};
    try {
      const projects = await client.getProjects();
      const proj = projects.find((p) => p.name === `networkstudio-${labSlug}`);
      if (proj) {
        if (proj.status !== "opened") {
          await client.openProject(proj.project_id);
        }
        const nodes = await client.getProjectNodes(proj.project_id);
        for (const n of nodes) {
          liveNodes[n.name] = { console: n.console, status: n.status };
        }
      }
    } catch (e) {
      console.warn("Could not fetch GNS3 nodes for evaluation, checking manualConfigs fallback", e);
    }

    // Agrupar comandos por dispositivo para ejecutar en paralelo (1 socket Telnet por equipo)
    const cmdsByDevice: Record<string, string[]> = {};
    for (const check of lab.checks) {
      if (!manualConfigs[check.device]) {
        if (!cmdsByDevice[check.device]) cmdsByDevice[check.device] = [];
        if (!cmdsByDevice[check.device].includes(check.command)) {
          cmdsByDevice[check.device].push(check.command);
        }
      }
    }

    const liveOutputs: Record<string, Record<string, string>> = {};
    await Promise.all(
      Object.entries(cmdsByDevice).map(async ([devName, cmds]) => {
        const live = liveNodes[devName];
        if (live?.console && live.status === "started") {
          const spec = lab.devices.find((d) => d.name === devName);
          liveOutputs[devName] = await runDeviceCommandsTelnet(
            gns3Host,
            live.console,
            spec?.template || "vios-l3",
            cmds,
            lab.credentials?.enable
          );
        }
      })
    );

    const results: {
      id: number;
      device: string;
      command: string;
      expected: string[];
      passed: boolean;
      points: number;
      maxPoints: number;
      missing: string[];
      outputPreview: string;
    }[] = [];
    let earnedPoints = 0;
    let totalPoints = 0;

    for (let idx = 0; idx < lab.checks.length; idx++) {
      const check: LabCheck = lab.checks[idx];
      totalPoints += check.points;
      const targetDev = check.device;
      const devOutput =
        manualConfigs[targetDev] || liveOutputs[targetDev]?.[check.command] || "";

      const missingContains = (check.contains || []).filter(
        (sub: string) => !devOutput.toLowerCase().includes(sub.toLowerCase())
      );

      const regexList = Array.isArray(check.regex)
        ? check.regex
        : typeof check.regex === "string"
        ? [check.regex]
        : [];
      const missingRegex = regexList.filter((pat: string) => {
        try {
          return !new RegExp(pat, "im").test(devOutput);
        } catch {
          return true;
        }
      });

      const anyOfList = check.anyOf || [];
      const anyOfOk =
        anyOfList.length === 0 ||
        anyOfList.some((opt: string) => devOutput.toLowerCase().includes(opt.toLowerCase()));
      const missingAnyOf = anyOfOk ? [] : [`uno de: ${anyOfList.join(" | ")}`];

      const allMissing = [...missingContains, ...missingRegex, ...missingAnyOf];
      const passed = allMissing.length === 0 && devOutput.trim().length > 0;
      const earned = passed ? check.points : 0;
      if (passed) {
        earnedPoints += check.points;
      }

      results.push({
        id: idx + 1,
        device: check.device,
        command: check.command,
        expected: check.contains,
        passed,
        points: earned,
        maxPoints: check.points,
        missing: allMissing,
        outputPreview: devOutput.trim().slice(-320),
      });
    }

    const percentage = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 100;
    const completed = percentage >= 80;

    const db = getDb();
    db.prepare(`
      INSERT INTO lab_progress (lab_slug, status, completed, checks_score, total_points, attempts, notes, completed_at, updated_at)
      VALUES (?, ?, ?, ?, ?, 1, ?, CASE WHEN ? = 1 THEN CURRENT_TIMESTAMP ELSE NULL END, CURRENT_TIMESTAMP)
      ON CONFLICT(lab_slug) DO UPDATE SET
        status = CASE WHEN excluded.completed = 1 OR lab_progress.completed = 1 THEN 'completed' ELSE 'in_progress' END,
        completed = MAX(lab_progress.completed, excluded.completed),
        checks_score = MAX(lab_progress.checks_score, excluded.checks_score),
        total_points = excluded.total_points,
        attempts = COALESCE(lab_progress.attempts, 0) + 1,
        notes = excluded.notes,
        completed_at = CASE WHEN excluded.completed = 1 AND COALESCE(lab_progress.completed, 0) = 0 THEN CURRENT_TIMESTAMP ELSE lab_progress.completed_at END,
        updated_at = CURRENT_TIMESTAMP
    `).run(
      labSlug,
      completed ? "completed" : "in_progress",
      completed ? 1 : 0,
      earnedPoints,
      totalPoints,
      JSON.stringify(results),
      completed ? 1 : 0
    );

    return NextResponse.json({
      labSlug,
      completed,
      passed: completed,
      percentage,
      earnedPoints,
      totalPoints,
      results,
    });
  } catch (err: any) {
    console.error("Evaluation error:", err);
    return NextResponse.json({ error: err.message || "Failed to evaluate lab" }, { status: 500 });
  }
}

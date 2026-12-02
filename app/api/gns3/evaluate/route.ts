import { NextResponse } from "next/server";
import { getLab, LabCheck } from "@/lib/content";
import { getDb } from "@/lib/db";
import { getGNS3Client } from "@/lib/gns3-client";
import { getGns3HostMeta } from "@/lib/settings";
import net from "node:net";

export const dynamic = "force-dynamic";

function getHostOnly() {
  return getGns3HostMeta().hostname;
}

function cleanTerminalText(raw: string): string {
  return raw
    .replace(/\x1b\[[0-9;?]*[A-Za-z]/g, "")
    .replace(/\x1b\][^\x07]*\x07/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "");
}

/**
 * Ejecuta múltiples comandos en un solo socket Telnet por dispositivo,
 * manejando automáticamente diálogo inicial Cisco IOS, paso a modo privilegiado (enable)
 * y comandos nativos para VPCS / FortiGate / Linux.
 */
async function runDeviceChecksTelnet(
  host: string,
  port: number,
  template: string,
  commands: string[],
  enablePass?: string
): Promise<Record<string, string>> {
  const isCisco =
    template.includes("vios") || template.includes("asa") || template.includes("router") || template.includes("switch");
  const isForti = template.includes("fortigate");
  const outputs: Record<string, string> = {};

  return new Promise((resolve) => {
    const socket = new net.Socket();
    let buffer = "";
    let settled = false;

    const finish = () => {
      if (settled) return;
      settled = true;
      socket.removeAllListeners();
      if (!socket.destroyed) socket.destroy();
      resolve(outputs);
    };

    const overallTimer = setTimeout(finish, 14000);

    socket.on("data", (chunk) => {
      // Filter Telnet IAC sequences cleanly
      const bytes: number[] = [];
      for (let i = 0; i < chunk.length; i++) {
        if (chunk[i] === 255 && i + 2 < chunk.length) {
          const cmd = chunk[i + 1];
          const opt = chunk[i + 2];
          if (cmd === 253) socket.write(Buffer.from([255, opt === 3 ? 251 : 252, opt]));
          else if (cmd === 251) socket.write(Buffer.from([255, opt === 1 || opt === 3 ? 253 : 254, opt]));
          i += 2;
        } else {
          bytes.push(chunk[i]);
        }
      }
      const txt = cleanTerminalText(Buffer.from(bytes).toString("utf8"));
      buffer += txt;
      if (txt.includes("--More--")) {
        socket.write(" ");
      }
    });

    socket.on("error", () => {
      clearTimeout(overallTimer);
      finish();
    });

    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

    socket.connect(port, host, async () => {
      try {
        socket.write("\r\n");
        await sleep(450);

        if (isCisco) {
          if (buffer.includes("initial configuration dialog")) {
            socket.write("no\r\n");
            await sleep(1200);
          }

          // Si está en User EXEC (>), intentar entrar a enable
          if (/[^\r\n]>\s*$/.test(buffer.trimEnd())) {
            buffer = "";
            socket.write("enable\r\n");
            await sleep(350);
            if (/Password:/i.test(buffer) && enablePass) {
              socket.write(`${enablePass}\r\n`);
              await sleep(350);
            }
          }

          socket.write("terminal length 0\r\n");
          await sleep(300);
        } else if (isForti) {
          if (/login:\s*$/i.test(buffer.trimEnd())) {
            buffer = "";
            socket.write("admin\r\n");
            await sleep(500);
            if (/Password:/i.test(buffer)) {
              socket.write(`${enablePass || ""}\r\n`);
              await sleep(600);
            }
          }
          socket.write("config system console\r\nset output standard\r\nend\r\n");
          await sleep(400);
        }

        for (const cmd of commands) {
          buffer = "";
          socket.write(`${cmd}\r\n`);
          await sleep(850);
          outputs[cmd] = buffer;
        }
      } catch {}
      clearTimeout(overallTimer);
      finish();
    });
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const labSlug = body.labSlug;
    const manualConfigs: Record<string, string> = body.manualConfigs || body.configs || {};

    if (!labSlug) {
      return NextResponse.json({ error: "labSlug is required" }, { status: 400 });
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
          liveOutputs[devName] = await runDeviceChecksTelnet(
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

      const missingRegex = (check.regex || []).filter((pat: string) => {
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

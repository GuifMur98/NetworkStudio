import net from "node:net";

/** Strips raw Telnet IAC (0xff) negotiation sequences and returns UTF-8 text. */
export function stripTelnetIac(data: Buffer): string {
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

/**
 * Pushes a sequence of configuration/CLI lines over a raw Telnet console socket,
 * skipping initial setup dialogs and handling optional enable passwords.
 */
export async function sendTelnetCliLines(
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
      socket.removeAllListeners();
      if (!socket.destroyed) socket.destroy();
      resolve({ ok, log: buffer.slice(-500) });
    };

    const timer = setTimeout(() => finish(false), 16000);
    socket.on("error", () => {
      clearTimeout(timer);
      finish(false);
    });
    socket.once("close", () => {
      clearTimeout(timer);
      finish(false);
    });
    socket.on("data", (d) => {
      buffer += stripTelnetIac(d);
    });

    socket.connect(port, host, async () => {
      try {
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
      } catch {
        clearTimeout(timer);
        finish(false);
      }
    });
  });
}

/** Strips ANSI escape sequences and normalizes CR/LF from Telnet terminal streams. */
export function cleanTerminalText(raw: string): string {
  return raw
    .replace(/\x1b\[[0-9;?]*[A-Za-z]/g, "")
    .replace(/\x1b\][^\x07]*\x07/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "");
}

/**
 * Executes multiple CLI commands over a single raw Telnet socket for a GNS3 node,
 * handling initial setup dialogs, privileged EXEC entry, paging disable, and VPCS/FortiOS.
 */
export async function runDeviceCommandsTelnet(
  host: string,
  port: number,
  template: string,
  commands: string[],
  enablePass?: string,
  commandWaitMs = 850
): Promise<Record<string, string>> {
  const tpl = template.toLowerCase();
  const isViptela =
    tpl.includes("vedge") ||
    tpl.includes("vbond") ||
    tpl.includes("vsmart") ||
    tpl.includes("viptela");
  const isCisco =
    tpl.includes("vios") ||
    tpl.includes("asa") ||
    tpl.includes("ftd") ||
    tpl.includes("csr") ||
    tpl.includes("c8000") ||
    tpl.includes("nexus") ||
    tpl.includes("router") ||
    tpl.includes("switch");
  const isForti = tpl.includes("forti");
  const isLinux =
    tpl.includes("linux") ||
    tpl.includes("noble") ||
    tpl.includes("ubuntu") ||
    tpl.includes("kali");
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

    const overallTimer = setTimeout(finish, 18000);

    socket.on("data", (chunk) => {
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
    socket.once("close", () => {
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
        } else if (isViptela) {
          if (/login:\s*$/i.test(buffer.trimEnd())) {
            buffer = "";
            socket.write("admin\r\n");
            await sleep(500);
            if (/Password:/i.test(buffer)) {
              socket.write(`${enablePass || "admin"}\r\n`);
              await sleep(600);
            }
          }
          socket.write("paginate false\r\n");
          await sleep(300);
        } else if (isLinux) {
          if (/login:\s*$/i.test(buffer.trimEnd())) {
            buffer = "";
            socket.write("ubuntu\r\n");
            await sleep(500);
            if (/Password:/i.test(buffer)) {
              socket.write("ubuntu\r\n");
              await sleep(600);
            }
          }
        }

        for (const cmd of commands) {
          buffer = "";
          socket.write(`${cmd}\r\n`);
          await sleep(commandWaitMs);
          outputs[cmd] = buffer;
        }
      } catch {}
      clearTimeout(overallTimer);
      finish();
    });
  });
}

/** Picks the best backup CLI command for a given node template/type. */
export function getBackupCommandForTemplate(templateOrType: string): string {
  const t = templateOrType.toLowerCase();
  if (t.includes("forti")) return "show full-configuration";
  if (t.includes("vpcs")) return "show";
  if (t.includes("linux") || t.includes("noble") || t.includes("ubuntu") || t.includes("kali")) {
    return "ip -brief addr && ip route";
  }
  return "show running-config";
}

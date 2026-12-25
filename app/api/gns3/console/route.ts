import { NextResponse } from "next/server";
import net from "node:net";
import { getGns3HostMeta } from "@/lib/settings";
import { parseJsonBody } from "@/lib/api-validation";

export const dynamic = "force-dynamic";

interface TelnetSession {
  key: string;
  host: string;
  port: number;
  socket: net.Socket;
  connected: boolean;
  connecting: boolean;
  error?: string;
  output: string;
  rawOutput: string;
  pendingEsc: string;
  cursor: number;
  listeners: Set<() => void>;
  iacState: "normal" | "iac" | "cmd" | "sb" | "sb_iac";
  iacCmd: number;
  lastActivity: number;
}

const g = globalThis as typeof globalThis & {
  __nsTelnetSessions?: Map<string, TelnetSession>;
  __nsTelnetReaper?: NodeJS.Timeout;
};

if (!g.__nsTelnetSessions) {
  g.__nsTelnetSessions = new Map<string, TelnetSession>();
}
const sessions = g.__nsTelnetSessions;

// Idle socket reaper: close Telnet sessions inactive > 15 minutes
if (!g.__nsTelnetReaper) {
  g.__nsTelnetReaper = setInterval(() => {
    const now = Date.now();
    for (const [key, sess] of sessions.entries()) {
      if (now - sess.lastActivity > 15 * 60 * 1000 && sess.listeners.size === 0) {
        if (!sess.socket.destroyed) sess.socket.destroy();
        sessions.delete(key);
      }
    }
  }, 60 * 1000);
  if (typeof g.__nsTelnetReaper.unref === "function") {
    g.__nsTelnetReaper.unref();
  }
}

function getGns3Hostname(): string {
  return getGns3HostMeta().hostname;
}

function appendOutput(session: TelnetSession, text: string) {
  if (!text) return;

  // Keep raw VT100 stream for xterm.js
  let rawBuf = session.rawOutput + text;
  if (rawBuf.length > 120000) {
    rawBuf = rawBuf.slice(-90000);
  }
  session.rawOutput = rawBuf;

  // Clean plain-text buffer for fallback / API inspection
  let combined = session.pendingEsc + text;
  session.pendingEsc = "";

  const lastEsc = combined.lastIndexOf("\x1b");
  if (lastEsc !== -1) {
    const tail = combined.slice(lastEsc);
    if (
      !/^\x1b(\[[0-9;?]*[A-Za-z]|\][^\x07]*\x07|[()#][A-Za-z0-9])/.test(tail) &&
      tail.length < 24
    ) {
      session.pendingEsc = tail;
      combined = combined.slice(0, lastEsc);
    }
  }

  const cleaned = combined
    .replace(/\x1b\[[0-9;?]*[A-Za-z]/g, "")
    .replace(/\x1b\][^\x07]*\x07/g, "")
    .replace(/\x1b[()#][A-Za-z0-9]/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "");

  if (cleaned) {
    let buf = session.output;
    for (const ch of cleaned) {
      if (ch === "\x08" || ch === "\x7f") {
        if (buf.length > 0 && !buf.endsWith("\n")) {
          buf = buf.slice(0, -1);
        }
      } else {
        buf += ch;
      }
    }
    if (buf.length > 80000) {
      buf = buf.slice(-60000);
    }
    session.output = buf;
  }

  session.cursor += text.length;
  session.lastActivity = Date.now();
  session.listeners.forEach((fn) => fn());
}

function processTelnetChunk(session: TelnetSession, chunk: Buffer) {
  const outBytes: number[] = [];

  for (let i = 0; i < chunk.length; i++) {
    const b = chunk[i];

    if (session.iacState === "normal") {
      if (b === 255) {
        session.iacState = "iac";
      } else {
        outBytes.push(b);
      }
    } else if (session.iacState === "iac") {
      if (b === 255) {
        outBytes.push(255);
        session.iacState = "normal";
      } else if (b === 250) {
        session.iacState = "sb";
      } else if (b >= 251 && b <= 254) {
        session.iacCmd = b;
        session.iacState = "cmd";
      } else {
        session.iacState = "normal";
      }
    } else if (session.iacState === "cmd") {
      const cmd = session.iacCmd;
      const opt = b;
      if (cmd === 253) {
        const reply = opt === 3 ? 251 : 252;
        if (!session.socket.destroyed) session.socket.write(Buffer.from([255, reply, opt]));
      } else if (cmd === 251) {
        const reply = opt === 1 || opt === 3 ? 253 : 254;
        if (!session.socket.destroyed) session.socket.write(Buffer.from([255, reply, opt]));
      }
      session.iacState = "normal";
    } else if (session.iacState === "sb") {
      if (b === 255) session.iacState = "sb_iac";
    } else if (session.iacState === "sb_iac") {
      if (b === 240) {
        session.iacState = "normal";
      } else if (b !== 255) {
        session.iacState = "sb";
      }
    }
  }

  if (outBytes.length > 0) {
    appendOutput(session, Buffer.from(outBytes).toString("utf8"));
  }
}

function getOrCreateSession(port: number): TelnetSession {
  const host = getGns3Hostname();
  const key = `${host}:${port}`;
  const existing = sessions.get(key);

  if (
    existing &&
    !existing.socket.destroyed &&
    (existing.connected || existing.connecting) &&
    existing.port === port
  ) {
    existing.lastActivity = Date.now();
    return existing;
  }

  if (existing && !existing.socket.destroyed) {
    existing.socket.destroy();
  }

  const socket = new net.Socket();
  const session: TelnetSession = {
    key,
    host,
    port,
    socket,
    connected: false,
    connecting: true,
    output: "",
    rawOutput: "",
    pendingEsc: "",
    cursor: 0,
    listeners: new Set(),
    iacState: "normal",
    iacCmd: 0,
    lastActivity: Date.now(),
  };

  sessions.set(key, session);

  socket.connect(port, host, () => {
    session.connected = true;
    session.connecting = false;
    session.error = undefined;
    appendOutput(session, `\x1b[36m[NetworkStudio Terminal] Conectado a ${host}:${port}\x1b[0m\r\n`);
    setTimeout(() => {
      if (!socket.destroyed) socket.write("\r\n");
    }, 200);
  });

  socket.on("data", (chunk) => {
    processTelnetChunk(session, chunk);
  });

  socket.on("error", (err) => {
    session.connected = false;
    session.connecting = false;
    session.error = err.message;
    appendOutput(session, `\r\n\x1b[31m[Error Telnet: ${err.message}]\x1b[0m\r\n`);
  });

  socket.on("close", () => {
    session.connected = false;
    session.connecting = false;
    session.listeners.forEach((fn) => fn());
  });

  return session;
}

async function waitForReady(session: TelnetSession, timeoutMs = 1500): Promise<void> {
  if (session.connected || !session.connecting) return;
  await new Promise<void>((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      session.socket.off("connect", finish);
      session.socket.off("error", finish);
      session.socket.off("close", finish);
      resolve();
    };
    const timer = setTimeout(finish, timeoutMs);
    session.socket.once("connect", finish);
    session.socket.once("error", finish);
    session.socket.once("close", finish);
  });
}

function escapeTelnetIac(text: string): Buffer {
  const buf = Buffer.from(text, "utf8");
  if (!buf.includes(0xff)) return buf;
  const out: number[] = [];
  for (const byte of buf) {
    out.push(byte);
    if (byte === 0xff) out.push(0xff);
  }
  return Buffer.from(out);
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const port = Number(searchParams.get("port"));
  const stream = searchParams.get("stream") === "1";

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return NextResponse.json({ error: "Puerto Telnet inválido (debe ser 1–65535)" }, { status: 400 });
  }

  const session = getOrCreateSession(port);
  await waitForReady(session, 1500);

  if (!stream) {
    return NextResponse.json({
      key: session.key,
      host: session.host,
      port: session.port,
      connected: session.connected,
      error: session.error,
      cursor: session.cursor,
      output: session.output,
      rawOutput: session.rawOutput,
    });
  }

  const encoder = new TextEncoder();
  let listenerRef: (() => void) | null = null;
  let heartbeat: NodeJS.Timeout | null = null;
  const cleanupStream = () => {
    if (listenerRef) {
      session.listeners.delete(listenerRef);
      listenerRef = null;
    }
    if (heartbeat) {
      clearInterval(heartbeat);
      heartbeat = null;
    }
  };

  const sseStream = new ReadableStream({
    start(controller) {
      let sentLength = session.rawOutput.length;

      // Initial snapshot
      try {
        const initPayload = JSON.stringify({
          type: "snapshot",
          connected: session.connected,
          error: session.error,
          cursor: session.cursor,
          raw: session.rawOutput,
        });
        controller.enqueue(encoder.encode(`data: ${initPayload}\n\n`));
      } catch {
        cleanupStream();
        return;
      }

      listenerRef = () => {
        try {
          const current = session.rawOutput;
          const delta = current.length >= sentLength ? current.slice(sentLength) : current;
          sentLength = current.length;
          const payload = JSON.stringify({
            type: "delta",
            connected: session.connected,
            error: session.error,
            cursor: session.cursor,
            delta,
          });
          controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
        } catch {
          cleanupStream();
        }
      };

      session.listeners.add(listenerRef);

      heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(": keepalive\n\n"));
        } catch {
          cleanupStream();
        }
      }, 15000);
    },
    cancel() {
      cleanupStream();
    },
  });

  return new Response(sseStream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}

export async function POST(req: Request) {
  try {
    const parsed = await parseJsonBody<Record<string, any>>(req);
    if (!parsed.ok) return parsed.response;
    const { port, action = "input", data = "" } = parsed.data;

    const portNum = Number(port);
    if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
      return NextResponse.json({ error: "Puerto Telnet inválido (debe ser 1–65535)" }, { status: 400 });
    }

    const host = getGns3Hostname();
    const key = `${host}:${portNum}`;

    if (action === "disconnect") {
      const existing = sessions.get(key);
      if (existing) {
        if (!existing.socket.destroyed) existing.socket.destroy();
        sessions.delete(key);
      }
      return NextResponse.json({ success: true, connected: false });
    }

    const session = getOrCreateSession(portNum);
    await waitForReady(session, 1500);

    if (action === "clear") {
      session.output = "";
      session.rawOutput = "";
      session.cursor += 1;
      session.listeners.forEach((fn) => fn());
      return NextResponse.json({ success: true });
    }

    if (action === "wake") {
      if (!session.socket.destroyed && session.connected) {
        session.socket.write("\r\n");
      }
      return NextResponse.json({ success: true, connected: session.connected });
    }

    if (action === "paste" || action === "paste_lines") {
      if (session.socket.destroyed || !session.connected) {
        return NextResponse.json({ error: "Sesión Telnet no conectada" }, { status: 409 });
      }
      const rawLines = Array.isArray(data)
        ? data.map((l) => String(l))
        : String(data).replace(/\r\n/g, "\n").split("\n");
      const lines = rawLines.slice(0, 500);
      for (const line of lines) {
        if (session.socket.destroyed) break;
        session.socket.write(escapeTelnetIac(`${line}\r\n`));
        await new Promise((r) => setTimeout(r, 50));
      }
      session.lastActivity = Date.now();
      return NextResponse.json({ success: true, linesSent: lines.length });
    }

    if (action === "input") {
      if (typeof data !== "string") {
        return NextResponse.json({ error: "data debe ser una cadena de texto" }, { status: 400 });
      }
      if (session.socket.destroyed || !session.connected) {
        return NextResponse.json({ error: "Sesión Telnet no conectada" }, { status: 409 });
      }
      session.socket.write(escapeTelnetIac(data));
      session.lastActivity = Date.now();
      return NextResponse.json({ success: true, connected: session.connected });
    }

    return NextResponse.json({ error: "Acción inválida" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

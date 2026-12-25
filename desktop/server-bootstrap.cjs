/**
 * Bootstrap preload executed inside NetworkStudio-Server.exe before Next.js standalone server.js.
 * Sets an explicit OS process title and attaches a parent-PID watchdog so the server never stays
 * running hidden/orphaned if the NetworkStudio desktop window exits unexpectedly.
 */
"use strict";

try {
  process.title = "NetworkStudio-Server";
} catch {}

const parentPid = Number(process.env.NETWORKSTUDIO_PARENT_PID || 0);
const port = process.env.PORT || "3000";

console.log(
  `[NetworkStudio-Server] Iniciado PID=${process.pid} ParentPID=${parentPid || "none"} Host=127.0.0.1:${port}`
);

if (Number.isInteger(parentPid) && parentPid > 0) {
  const watchdog = setInterval(() => {
    try {
      process.kill(parentPid, 0);
    } catch {
      console.log(
        `[NetworkStudio-Server] Proceso padre (${parentPid}) finalizó. Deteniendo servidor (${process.pid}) para no quedar oculto.`
      );
      clearInterval(watchdog);
      process.exit(0);
    }
  }, 3000);
  if (typeof watchdog.unref === "function") {
    watchdog.unref();
  }
}

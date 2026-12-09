const { app, BrowserWindow, Menu, shell, ipcMain, dialog, session } = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const os = require("node:os");
const net = require("node:net");
const http = require("node:http");
const { spawn, execSync } = require("node:child_process");

let mainWindow = null;
let ovaWindow = null;
let activeOvaItem = null;
let ovaTargetDir = "";
let ovaSessionHooked = false;
let serverProc = null;
let autoUpdater = null;
let appLocalUrl = "";

const ALLOWED_CONSOLE_BINS = new Set([
  "putty",
  "putty.exe",
  "kitty",
  "kitty.exe",
  "wt",
  "wt.exe",
  "ttermpro",
  "ttermpro.exe",
  "teraterm",
  "securecrt",
  "securecrt.exe",
  "mobaxterm",
  "mobaxterm.exe",
  "xshell",
  "xshell.exe",
  "mintty",
  "mintty.exe",
  "alacritty",
  "alacritty.exe",
  "wezterm",
  "wezterm.exe",
  "vncviewer",
  "vncviewer.exe",
  "tvnviewer",
  "tvnviewer.exe",
]);

function isAllowedExternalHttpUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function isSameOriginUrl(targetUrl, baseUrl) {
  try {
    return new URL(targetUrl).origin === new URL(baseUrl).origin;
  } catch {
    return false;
  }
}

function assertLocalIpcSender(event) {
  if (!appLocalUrl) return false;
  const senderUrl = event?.senderFrame?.url || "";
  return isSameOriginUrl(senderUrl, appLocalUrl);
}

try {
  autoUpdater = require("electron-updater").autoUpdater;
  autoUpdater.autoDownload = false;
} catch {
  autoUpdater = null;
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
  process.exit(0);
}

app.on("second-instance", () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

function checkPortAvailable(port) {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.once("error", () => resolve(false));
    srv.once("listening", () => {
      srv.close(() => resolve(true));
    });
    srv.listen(port, "127.0.0.1");
  });
}

async function pickPort(preferred = 3000) {
  if (await checkPortAvailable(preferred)) return preferred;
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      srv.close(() => resolve(addr.port));
    });
  });
}

function waitForServer(url, timeoutMs = 30000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      http
        .get(url, (res) => {
          res.resume();
          resolve(true);
        })
        .on("error", () => {
          if (Date.now() - start > timeoutMs) {
            reject(new Error(`Timeout waiting for NetworkStudio server at ${url}`));
          } else {
            setTimeout(attempt, 350);
          }
        });
    };
    attempt();
  });
}

function killServerProc() {
  if (!serverProc) return;
  try {
    if (process.platform === "win32" && serverProc.pid) {
      execSync(`taskkill /PID ${serverProc.pid} /T /F`, { stdio: "ignore" });
    } else {
      serverProc.kill("SIGTERM");
    }
  } catch {}
  serverProc = null;
}

function resolvePaths() {
  if (app.isPackaged) {
    const res = process.resourcesPath;
    return {
      standaloneDir: path.join(res, "standalone"),
      contentDir: path.join(res, "content"),
      nodeBin: path.join(res, "node-runtime", process.platform === "win32" ? "node.exe" : "node"),
      dataRoot: app.getPath("userData"),
      isPackaged: true,
    };
  }
  const rootDir = path.resolve(__dirname, "..");
  return {
    standaloneDir: path.join(rootDir, ".next", "standalone"),
    contentDir: path.join(rootDir, "content"),
    nodeBin: process.platform === "win32" ? "node.exe" : "node",
    dataRoot: rootDir,
    isPackaged: false,
  };
}

function sendUpdateStatus(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("ns:update-status", payload);
  }
}

function setupUpdaterHandlers() {
  if (autoUpdater) {
    autoUpdater.on("checking-for-update", () =>
      sendUpdateStatus({ state: "checking", message: "Comprobando actualizaciones..." })
    );
    autoUpdater.on("update-available", (info) =>
      sendUpdateStatus({
        state: "available",
        version: info?.version,
        message: `Nueva versión v${info?.version} lista para descargar.`,
      })
    );
    autoUpdater.on("update-not-available", () =>
      sendUpdateStatus({ state: "up-to-date", message: "Tienes la última versión instalada." })
    );
    autoUpdater.on("download-progress", (prog) =>
      sendUpdateStatus({
        state: "downloading",
        percent: Math.round(prog?.percent || 0),
        message: `Descargando actualización: ${Math.round(prog?.percent || 0)}%`,
      })
    );
    autoUpdater.on("update-downloaded", (info) => {
      sendUpdateStatus({
        state: "ready",
        message: `Versión v${info?.version} descargada. Reiniciando para instalar...`,
      });
      setTimeout(() => {
        killServerProc();
        autoUpdater.quitAndInstall();
      }, 1200);
    });
    autoUpdater.on("error", (err) =>
      sendUpdateStatus({ state: "error", message: err?.message || "Error al actualizar" })
    );
  }

  ipcMain.handle("ns:check-updates", async (event) => {
    if (!assertLocalIpcSender(event)) return { supported: false, message: "Origen IPC no autorizado." };
    if (!app.isPackaged || !autoUpdater) {
      return { supported: false, message: "Auto-updater activo únicamente en versión instalada Setup." };
    }
    try {
      const res = await autoUpdater.checkForUpdates();
      return { supported: true, version: res?.updateInfo?.version };
    } catch (err) {
      return { supported: false, message: err?.message || "No se pudo consultar updates." };
    }
  });

  ipcMain.handle("ns:download-update", async (event) => {
    if (!assertLocalIpcSender(event)) return { started: false, message: "Origen IPC no autorizado." };
    if (!app.isPackaged || !autoUpdater) {
      return { started: false, message: "Descarga manual requerida en modo desarrollo/portable." };
    }
    try {
      await autoUpdater.downloadUpdate();
      return { started: true };
    } catch (err) {
      return { started: false, message: err?.message || "Error iniciando descarga." };
    }
  });
}

function sendOvaProgress(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("ns:ova-progress", payload);
  }
}

function setupOvaHandlers() {
  ipcMain.handle("ns:pick-folder", async (event, defaultPath) => {
    if (!assertLocalIpcSender(event)) return { canceled: true };
    const res = await dialog.showOpenDialog(mainWindow || undefined, {
      title: "Seleccionar carpeta destino para GNS3 VM (.ova)",
      defaultPath: defaultPath && fs.existsSync(defaultPath) ? defaultPath : undefined,
      properties: ["openDirectory", "createDirectory"],
    });
    if (res.canceled || !res.filePaths || res.filePaths.length === 0) {
      return { canceled: true };
    }
    return { canceled: false, path: res.filePaths[0] };
  });

  ipcMain.handle("ns:show-in-folder", async (event, targetPath) => {
    if (!assertLocalIpcSender(event) || !targetPath) return { ok: false };
    if (fs.existsSync(targetPath)) {
      const st = fs.statSync(targetPath);
      if (st.isFile()) {
        shell.showItemInFolder(targetPath);
      } else {
        await shell.openPath(targetPath);
      }
      return { ok: true };
    }
    const parent = path.dirname(targetPath);
    if (fs.existsSync(parent)) {
      await shell.openPath(parent);
      return { ok: true };
    }
    return { ok: false };
  });

  ipcMain.handle("ns:ova-start-browser", async (event, payload) => {
    if (!assertLocalIpcSender(event)) {
      return { started: false, error: "Origen IPC no autorizado." };
    }
    const url = typeof payload?.url === "string" ? payload.url.trim() : "";
    const targetDir = typeof payload?.targetDir === "string" ? payload.targetDir.trim() : "";
    if (!url || !isAllowedExternalHttpUrl(url)) {
      return { started: false, error: "URL de descarga inválida." };
    }
    if (activeOvaItem) {
      return { started: false, error: "Ya hay una descarga de OVA en progreso." };
    }
    const finalDir = targetDir || path.join(os.homedir(), "Downloads", "NetworkStudio-OVA");
    fs.mkdirSync(finalDir, { recursive: true });
    ovaTargetDir = finalDir;

    const ovaSession = session.fromPartition("persist:networkstudio-ova");
    if (!ovaSessionHooked) {
      ovaSessionHooked = true;
      ovaSession.on("will-download", (_ev, item) => {
        activeOvaItem = item;
        const baseName = path.basename(item.getFilename() || "GNS3 VM.ova").replace(/[<>:"/\\|?*\x00-\x1f]/g, "_") || "GNS3 VM.ova";
        const safeName = baseName.toLowerCase().endsWith(".ova") ? baseName : `${baseName}.ova`;
        const savePath = path.join(ovaTargetDir || finalDir, safeName);
        item.setSavePath(savePath);

        if (ovaWindow && !ovaWindow.isDestroyed()) {
          ovaWindow.hide();
        }

        let lastTickTime = Date.now();
        let lastBytes = 0;
        let lastSpeedMbps = 0;

        sendOvaProgress({
          status: "downloading",
          filename: safeName,
          savedPath: savePath,
          downloadedBytes: item.getReceivedBytes(),
          totalBytes: item.getTotalBytes(),
          percent: 0,
          speedMbps: 0,
          canResume: item.canResume(),
        });

        item.on("updated", (_uEv, state) => {
          const received = item.getReceivedBytes();
          const total = item.getTotalBytes();
          const percent = total > 0 ? Math.min(100, Number(((received / total) * 100).toFixed(1))) : 0;
          const now = Date.now();
          if (now - lastTickTime >= 400) {
            const bytesPerSec = (received - lastBytes) / ((now - lastTickTime) / 1000);
            lastSpeedMbps = Number(((Math.max(0, bytesPerSec) * 8) / 1_000_000).toFixed(2));
            lastTickTime = now;
            lastBytes = received;
          }

          let mappedStatus = "downloading";
          if (item.isPaused() || state === "interrupted") mappedStatus = "paused";

          sendOvaProgress({
            status: mappedStatus,
            filename: safeName,
            savedPath: savePath,
            downloadedBytes: received,
            totalBytes: total,
            percent,
            speedMbps: lastSpeedMbps,
            canResume: item.canResume(),
          });
        });

        item.once("done", (_dEv, state) => {
          const received = item.getReceivedBytes();
          const total = item.getTotalBytes();
          activeOvaItem = null;
          if (ovaWindow && !ovaWindow.isDestroyed()) {
            ovaWindow.close();
          }
          sendOvaProgress({
            status:
              state === "completed"
                ? "completed"
                : state === "cancelled"
                  ? "cancelled"
                  : "error",
            filename: safeName,
            savedPath: savePath,
            downloadedBytes: received,
            totalBytes: total || received,
            percent:
              state === "completed"
                ? 100
                : total > 0
                  ? Math.round((received / total) * 100)
                  : 0,
            speedMbps: 0,
            error:
              state === "completed" || state === "cancelled"
                ? null
                : `Descarga finalizada con estado: ${state}`,
            canResume: false,
          });
        });
      });
    }

    if (ovaWindow && !ovaWindow.isDestroyed()) {
      ovaWindow.close();
    }

    ovaWindow = new BrowserWindow({
      width: 1024,
      height: 740,
      parent: mainWindow || undefined,
      title: "Descargar GNS3 VM (.ova) — OneDrive",
      backgroundColor: "#060911",
      autoHideMenuBar: true,
      webPreferences: {
        session: ovaSession,
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });

    ovaWindow.webContents.setWindowOpenHandler(({ url: nextUrl }) => {
      if (isAllowedExternalHttpUrl(nextUrl) && ovaWindow && !ovaWindow.isDestroyed()) {
        ovaWindow.loadURL(nextUrl).catch(() => {});
      }
      return { action: "deny" };
    });

    ovaWindow.webContents.on("will-navigate", (navEvent, nextUrl) => {
      if (!isAllowedExternalHttpUrl(nextUrl)) {
        navEvent.preventDefault();
      }
    });

    ovaWindow.on("closed", () => {
      ovaWindow = null;
    });

    await ovaWindow.loadURL(url);
    return { started: true, targetDir: finalDir };
  });

  ipcMain.handle("ns:ova-pause", async (event) => {
    if (!assertLocalIpcSender(event)) return { ok: false };
    if (activeOvaItem && !activeOvaItem.isPaused()) {
      activeOvaItem.pause();
      return { ok: true };
    }
    return { ok: false };
  });

  ipcMain.handle("ns:ova-resume", async (event) => {
    if (!assertLocalIpcSender(event)) return { ok: false };
    if (activeOvaItem && activeOvaItem.canResume()) {
      activeOvaItem.resume();
      return { ok: true };
    }
    return { ok: false };
  });

  ipcMain.handle("ns:ova-cancel", async (event) => {
    if (!assertLocalIpcSender(event)) return { ok: false };
    if (activeOvaItem) {
      activeOvaItem.cancel();
      return { ok: true };
    }
    return { ok: false };
  });

  ipcMain.handle("ns:launch-external-console", async (event, payload) => {
    if (!assertLocalIpcSender(event)) {
      return { ok: false, error: "Origen IPC no autorizado." };
    }
    try {
      const host = String(payload?.host || "").trim();
      const port = Number(payload?.port);
      const consoleType = String(payload?.consoleType || "telnet").toLowerCase();
      const nodeName = String(payload?.nodeName || "node").replace(/[^\w.-]+/g, "_");
      const cmdTemplate = String(payload?.commandTemplate || "").trim();

      if (!host || !/^[a-zA-Z0-9._:-]+$/.test(host) || !Number.isInteger(port) || port < 1 || port > 65535) {
        return { ok: false, error: "Host o puerto de consola inválido." };
      }

      if (cmdTemplate && !cmdTemplate.includes("://")) {
        const tokens = cmdTemplate.match(/(?:[^\s"]+|"[^"]*")+/g) || [];
        if (tokens.length > 0) {
          const bin = tokens[0].replace(/^"|"$/g, "");
          const binBase = path.basename(bin).toLowerCase();
          if (!ALLOWED_CONSOLE_BINS.has(binBase)) {
            return {
              ok: false,
              error: `Ejecutable de consola no permitido (${binBase}). Usa PuTTY, Windows Terminal (wt.exe) o un cliente de consola soportado.`,
            };
          }
          const args = tokens.slice(1).map((t) =>
            t
              .replace(/^"|"$/g, "")
              .replace(/\{host\}/gi, host)
              .replace(/\{port\}/gi, String(port))
              .replace(/\{name\}/gi, nodeName)
          );
          const child = spawn(bin, args, { detached: true, stdio: "ignore", windowsHide: false });
          child.unref();
          return { ok: true, mode: "custom" };
        }
      }

      if (consoleType === "telnet" && process.platform === "win32") {
        const candidates = [
          "C:\\Program Files\\PuTTY\\putty.exe",
          "C:\\Program Files (x86)\\PuTTY\\putty.exe",
          path.join(process.env.LOCALAPPDATA || "", "Programs", "PuTTY", "putty.exe"),
        ];
        const puttyBin = candidates.find((p) => p && fs.existsSync(p));
        if (puttyBin) {
          const child = spawn(puttyBin, ["-telnet", host, String(port)], {
            detached: true,
            stdio: "ignore",
            windowsHide: false,
          });
          child.unref();
          return { ok: true, mode: "putty" };
        }
      }

      const proto =
        consoleType === "vnc"
          ? "vnc"
          : consoleType === "spice"
          ? "spice"
          : consoleType === "http" || consoleType === "https"
          ? consoleType
          : "telnet";
      await shell.openExternal(`${proto}://${host}:${port}`);
      return { ok: true, mode: proto };
    } catch (err) {
      return { ok: false, error: err?.message || "Error abriendo consola externa" };
    }
  });
}

async function startDesktopApp() {
  Menu.setApplicationMenu(null);
  setupUpdaterHandlers();
  setupOvaHandlers();

  const paths = resolvePaths();
  const serverJs = path.join(paths.standaloneDir, "server.js");
  if (!fs.existsSync(serverJs)) {
    dialog.showErrorBox(
      "Error de inicio de NetworkStudio",
      `No se encontró el servidor Next.js standalone en:\n${serverJs}`
    );
    app.quit();
    return;
  }

  const dataDir = path.join(paths.dataRoot, "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const port = await pickPort(3000);
  const localUrl = `http://127.0.0.1:${port}`;
  appLocalUrl = localUrl;

  serverProc = spawn(paths.nodeBin, [serverJs], {
    cwd: paths.standaloneDir,
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
    env: {
      ...process.env,
      NODE_ENV: "production",
      PORT: String(port),
      HOSTNAME: "127.0.0.1",
      NETWORKSTUDIO_DATA_DIR: paths.dataRoot,
      NETWORKSTUDIO_CONTENT_DIR: paths.contentDir,
      NETWORKSTUDIO_PACKAGED: paths.isPackaged ? "1" : "0",
    },
  });

  serverProc.on("exit", (code) => {
    if (code && code !== 0 && mainWindow && !mainWindow.isDestroyed()) {
      console.error(`Next standalone server exited with code ${code}`);
    }
  });

  await waitForServer(`${localUrl}/api/health`, 30000);

  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    title: "NetworkStudio — Laboratorios GNS3 & CCNA/CCNP",
    backgroundColor: "#060911",
    icon: path.join(__dirname, "build", "icon.ico"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedExternalHttpUrl(url)) {
      shell.openExternal(url);
    }
    return { action: "deny" };
  });

  mainWindow.webContents.on("will-navigate", (event, targetUrl) => {
    if (!isSameOriginUrl(targetUrl, localUrl)) {
      event.preventDefault();
      if (isAllowedExternalHttpUrl(targetUrl)) {
        shell.openExternal(targetUrl);
      }
    }
  });

  await mainWindow.loadURL(localUrl);
}

app.whenReady().then(startDesktopApp).catch((err) => {
  dialog.showErrorBox("Error fatal en NetworkStudio", err?.stack || String(err));
  killServerProc();
  app.quit();
});

app.on("before-quit", () => {
  killServerProc();
});

app.on("window-all-closed", () => {
  killServerProc();
  app.quit();
});

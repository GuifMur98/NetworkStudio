const {
  app,
  BrowserWindow,
  Menu,
  Tray,
  nativeImage,
  shell,
  ipcMain,
  dialog,
  session,
} = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const os = require("node:os");
const net = require("node:net");
const http = require("node:http");
const { spawn, execSync } = require("node:child_process");

try {
  process.title = "NetworkStudio";
} catch {}

app.setName("NetworkStudio");
if (process.platform === "win32") {
  app.setAppUserModelId("com.networkstudio.app");
}

let mainWindow = null;
let ovaWindow = null;
let processMonitorWindow = null;
let appTray = null;
let activeOvaItem = null;
let ovaTargetDir = "";
let ovaSessionHooked = false;
let serverProc = null;
let autoUpdater = null;
let appLocalUrl = "";
let activePort = 3000;
let activeNodeBin = "";
let serverStartedAt = null;
let isQuitting = false;
const serverLogs = [];
const MAX_SERVER_LOGS = 300;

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

function hasHeaderCaseInsensitive(headers, targetName) {
  const lower = targetName.toLowerCase();
  return Object.keys(headers || {}).some((k) => k.toLowerCase() === lower);
}

function assertLocalIpcSender(event) {
  if (!appLocalUrl) return false;
  const frame = event?.senderFrame;
  if (!frame) return false;
  let localOrigin = "";
  try {
    localOrigin = new URL(appLocalUrl).origin;
  } catch {
    return false;
  }
  const frameOrigin =
    typeof frame.origin === "string" && frame.origin && frame.origin !== "null"
      ? frame.origin
      : "";
  if (frameOrigin) {
    return frameOrigin === localOrigin;
  }
  if (typeof frame.url === "string" && frame.url) {
    return isSameOriginUrl(frame.url, appLocalUrl);
  }
  return false;
}

function resolveIconPath(filename) {
  if (app.isPackaged) {
    const unpacked = path.join(process.resourcesPath, "icons", filename);
    if (fs.existsSync(unpacked)) return unpacked;
  }
  const localBuild = path.join(__dirname, "build", filename);
  if (fs.existsSync(localBuild)) return localBuild;
  return path.join(__dirname, "build", "icon.ico");
}

function appendServerLog(stream, chunk) {
  const text = String(chunk || "");
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length === 0) return;

  const timestamp = new Date().toISOString();
  for (const line of lines) {
    const entry = { timestamp, stream, line };
    serverLogs.push(entry);
    if (serverLogs.length > MAX_SERVER_LOGS) {
      serverLogs.shift();
    }
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send("ns:server-log", entry);
    }
    if (processMonitorWindow && !processMonitorWindow.isDestroyed()) {
      processMonitorWindow.webContents.send("ns:server-log", entry);
    }
  }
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

app.on("web-contents-created", (_event, contents) => {
  contents.on("will-attach-webview", (webviewEvent) => {
    webviewEvent.preventDefault();
  });
});

app.on("second-instance", () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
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
  serverStartedAt = null;
}

function resolvePaths() {
  if (app.isPackaged) {
    const res = process.resourcesPath;
    const namedServerBin = path.join(
      res,
      "node-runtime",
      process.platform === "win32" ? "NetworkStudio-Server.exe" : "node"
    );
    const fallbackNodeBin = path.join(
      res,
      "node-runtime",
      process.platform === "win32" ? "node.exe" : "node"
    );
    return {
      standaloneDir: path.join(res, "standalone"),
      contentDir: path.join(res, "content"),
      nodeBin: fs.existsSync(namedServerBin) ? namedServerBin : fallbackNodeBin,
      serverBootstrap: path.join(res, "standalone", "server-bootstrap.cjs"),
      dataRoot: app.getPath("userData"),
      isPackaged: true,
    };
  }
  const rootDir = path.resolve(__dirname, "..");
  return {
    standaloneDir: path.join(rootDir, ".next", "standalone"),
    contentDir: path.join(rootDir, "content"),
    nodeBin: process.platform === "win32" ? "node.exe" : "node",
    serverBootstrap: path.join(__dirname, "server-bootstrap.cjs"),
    dataRoot: rootDir,
    isPackaged: false,
  };
}

function getProcessSnapshot() {
  const metrics = app.getAppMetrics().map((m) => ({
    pid: m.pid,
    type: m.type,
    name: m.name || `NetworkStudio (${m.type})`,
    cpuPercent: Number((m.cpu?.percentCPUUsage || 0).toFixed(1)),
    memoryMB: Number(((m.memory?.workingSetSize || 0) / 1024).toFixed(1)),
  }));

  const windows = BrowserWindow.getAllWindows().map((w) => ({
    id: w.id,
    title: w.getTitle(),
    visible: w.isVisible(),
    minimized: w.isMinimized(),
  }));

  const serverRunning = Boolean(serverProc && serverProc.exitCode === null && !serverProc.killed);

  return {
    appName: app.getName(),
    appId: "com.networkstudio.app",
    version: app.getVersion(),
    packaged: app.isPackaged,
    hiddenBackgroundProcesses: false,
    localUrl: appLocalUrl,
    port: activePort,
    mainProcess: {
      pid: process.pid,
      title: process.title,
      executable: path.basename(process.execPath),
      execPath: process.execPath,
    },
    serverProcess: {
      pid: serverProc?.pid || null,
      title: "NetworkStudio-Server",
      executable: activeNodeBin ? path.basename(activeNodeBin) : "NetworkStudio-Server.exe",
      execPath: activeNodeBin,
      running: serverRunning,
      port: activePort,
      uptimeSeconds: serverStartedAt ? Math.round((Date.now() - serverStartedAt) / 1000) : 0,
    },
    appMetrics: metrics,
    activeWindows: windows,
    recentLogs: serverLogs.slice(-150),
  };
}

function openProcessMonitorWindow() {
  if (!appLocalUrl) return;
  if (processMonitorWindow && !processMonitorWindow.isDestroyed()) {
    if (processMonitorWindow.isMinimized()) processMonitorWindow.restore();
    processMonitorWindow.show();
    processMonitorWindow.focus();
    return;
  }

  processMonitorWindow = new BrowserWindow({
    width: 980,
    height: 700,
    minWidth: 760,
    minHeight: 520,
    title: "NetworkStudio — Monitor de Procesos y Consola en Vivo",
    backgroundColor: "#05080f",
    icon: resolveIconPath("icon.ico"),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  processMonitorWindow.webContents.on("will-navigate", (event, targetUrl) => {
    if (!isSameOriginUrl(targetUrl, appLocalUrl)) {
      event.preventDefault();
      if (isAllowedExternalHttpUrl(targetUrl)) {
        shell.openExternal(targetUrl);
      }
    }
  });

  processMonitorWindow.on("closed", () => {
    processMonitorWindow = null;
  });

  processMonitorWindow.loadURL(`${appLocalUrl}/monitor`).catch(() => {});
}

function refreshTrayMenu() {
  if (!appTray || appTray.isDestroyed()) return;
  const serverPidLabel = serverProc?.pid ? `PID ${serverProc.pid}` : "Detenido";
  appTray.setToolTip(`NetworkStudio v${app.getVersion()} — ${appLocalUrl} (${serverPidLabel})`);
  const contextMenu = Menu.buildFromTemplate([
    {
      label: `NetworkStudio v${app.getVersion()} (Visible)`,
      enabled: false,
    },
    {
      label: `Servidor: ${appLocalUrl} · ${serverPidLabel}`,
      enabled: false,
    },
    { type: "separator" },
    {
      label: "Abrir NetworkStudio",
      click: () => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          if (mainWindow.isMinimized()) mainWindow.restore();
          mainWindow.show();
          mainWindow.focus();
        }
      },
    },
    {
      label: "Monitor de Procesos y Consola",
      click: () => openProcessMonitorWindow(),
    },
    {
      label: "Abrir en Navegador Web",
      click: () => {
        if (appLocalUrl) shell.openExternal(appLocalUrl);
      },
    },
    { type: "separator" },
    {
      label: "Salir y cerrar todos los procesos",
      click: () => {
        isQuitting = true;
        killServerProc();
        app.quit();
      },
    },
  ]);
  appTray.setContextMenu(contextMenu);
}

function createAppTray() {
  if (appTray) return;
  const trayPath = resolveIconPath("tray-icon.png");
  let trayImg = nativeImage.createFromPath(trayPath);
  if (trayImg.isEmpty()) {
    trayImg = nativeImage.createFromPath(resolveIconPath("icon.png"));
  }
  if (process.platform === "win32" && !trayImg.isEmpty()) {
    trayImg = trayImg.resize({ width: 32, height: 32 });
  }
  appTray = new Tray(trayImg);
  appTray.on("click", () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
  refreshTrayMenu();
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
        isQuitting = true;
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

  ipcMain.handle("ns:get-processes", async (event) => {
    if (!assertLocalIpcSender(event)) return null;
    return getProcessSnapshot();
  });

  ipcMain.handle("ns:open-process-monitor", async (event) => {
    if (!assertLocalIpcSender(event)) return { ok: false };
    openProcessMonitorWindow();
    return { ok: true };
  });

  ipcMain.handle("ns:focus-main", async (event, route) => {
    if (!assertLocalIpcSender(event)) return { ok: false };
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
      if (typeof route === "string" && route.startsWith("/") && appLocalUrl) {
        await mainWindow.loadURL(`${appLocalUrl}${route}`).catch(() => {});
      }
      return { ok: true };
    }
    return { ok: false };
  });

  ipcMain.handle("ns:quit-all", async (event) => {
    if (!assertLocalIpcSender(event)) return { ok: false };
    isQuitting = true;
    killServerProc();
    setTimeout(() => app.quit(), 100);
    return { ok: true };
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
    if (!assertLocalIpcSender(event) || typeof targetPath !== "string") {
      return { ok: false };
    }
    const raw = targetPath.trim();
    if (!raw || raw.startsWith("\\\\") || raw.startsWith("//") || !path.isAbsolute(raw)) {
      return { ok: false };
    }
    const resolved = path.resolve(raw);
    if (resolved.startsWith("\\\\")) {
      return { ok: false };
    }
    if (fs.existsSync(resolved)) {
      const st = fs.statSync(resolved);
      if (st.isFile()) {
        shell.showItemInFolder(resolved);
        return { ok: true };
      }
      if (st.isDirectory()) {
        await shell.openPath(resolved);
        return { ok: true };
      }
      return { ok: false };
    }
    const parent = path.dirname(resolved);
    if (parent !== resolved && fs.existsSync(parent) && fs.statSync(parent).isDirectory()) {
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
      ovaSession.setPermissionRequestHandler((_wc, _perm, cb) => cb(false));
      ovaSession.on("will-download", (_ev, item) => {
        activeOvaItem = item;
        const baseName =
          path
            .basename(item.getFilename() || "GNS3 VM.ova")
            .replace(/[<>:"/\\|?*\x00-\x1f]/g, "_") || "GNS3 VM.ova";
        const safeName = baseName.toLowerCase().endsWith(".ova") ? baseName : `${baseName}.ova`;
        const savePath = path.join(ovaTargetDir || finalDir, safeName);
        item.setSavePath(savePath);

        if (ovaWindow && !ovaWindow.isDestroyed()) {
          ovaWindow.setTitle(`Descargando ${safeName} — NetworkStudio`);
          ovaWindow.minimize();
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

          if (ovaWindow && !ovaWindow.isDestroyed()) {
            ovaWindow.setTitle(`Descargando ${safeName} (${percent}%) — NetworkStudio`);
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
      title: "Descargar GNS3 VM (.ova) — NetworkStudio",
      backgroundColor: "#060911",
      icon: resolveIconPath("icon.ico"),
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
          const bin = tokens[0].replace(/^"|"$/g, "").trim();
          const binBase = path.basename(bin).toLowerCase();
          const hasPathSep = bin.includes("/") || bin.includes("\\");
          const hasParentTraversal = bin.includes("..");
          const isBareAllowed = !hasPathSep && !hasParentTraversal && ALLOWED_CONSOLE_BINS.has(bin.toLowerCase());
          let isExistingAbsAllowed = false;
          if (
            hasPathSep &&
            !hasParentTraversal &&
            !bin.startsWith("\\\\") &&
            path.isAbsolute(bin) &&
            ALLOWED_CONSOLE_BINS.has(binBase)
          ) {
            try {
              const resolvedBin = path.resolve(bin);
              isExistingAbsAllowed =
                !resolvedBin.startsWith("\\\\") &&
                fs.existsSync(resolvedBin) &&
                fs.statSync(resolvedBin).isFile();
            } catch {
              isExistingAbsAllowed = false;
            }
          }
          if (!isBareAllowed && !isExistingAbsAllowed) {
            return {
              ok: false,
              error: `Ejecutable de consola no permitido (${binBase || bin}). Usa PuTTY, Windows Terminal (wt.exe) o un cliente de consola soportado.`,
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

  activePort = await pickPort(3000);
  const localUrl = `http://127.0.0.1:${activePort}`;
  appLocalUrl = localUrl;
  activeNodeBin = paths.nodeBin;
  serverStartedAt = Date.now();

  session.defaultSession.setPermissionRequestHandler((_wc, _perm, cb) => cb(false));
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    if (!isSameOriginUrl(details.url, appLocalUrl)) {
      callback({ responseHeaders: details.responseHeaders });
      return;
    }
    const responseHeaders = { ...(details.responseHeaders || {}) };
    if (!hasHeaderCaseInsensitive(responseHeaders, "X-Content-Type-Options")) {
      responseHeaders["X-Content-Type-Options"] = ["nosniff"];
    }
    if (!hasHeaderCaseInsensitive(responseHeaders, "Referrer-Policy")) {
      responseHeaders["Referrer-Policy"] = ["strict-origin-when-cross-origin"];
    }
    if (!hasHeaderCaseInsensitive(responseHeaders, "X-Frame-Options")) {
      responseHeaders["X-Frame-Options"] = ["SAMEORIGIN"];
    }
    callback({ responseHeaders });
  });

  const spawnArgs = fs.existsSync(paths.serverBootstrap)
    ? ["-r", paths.serverBootstrap, serverJs]
    : [serverJs];

  serverProc = spawn(paths.nodeBin, spawnArgs, {
    cwd: paths.standaloneDir,
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
    env: {
      ...process.env,
      NODE_ENV: "production",
      PORT: String(activePort),
      HOSTNAME: "127.0.0.1",
      NETWORKSTUDIO_DATA_DIR: paths.dataRoot,
      NETWORKSTUDIO_CONTENT_DIR: paths.contentDir,
      NETWORKSTUDIO_PACKAGED: paths.isPackaged ? "1" : "0",
      NETWORKSTUDIO_PARENT_PID: String(process.pid),
      NETWORKSTUDIO_APP_NAME: "NetworkStudio",
    },
  });

  serverProc.stdout?.on("data", (chunk) => appendServerLog("stdout", chunk));
  serverProc.stderr?.on("data", (chunk) => appendServerLog("stderr", chunk));

  serverProc.on("exit", (code) => {
    appendServerLog("system", `[NetworkStudio-Server] Proceso finalizado con código ${code ?? 0}`);
    refreshTrayMenu();
    if (!isQuitting && code && code !== 0 && mainWindow && !mainWindow.isDestroyed()) {
      console.error(`NetworkStudio-Server exited with code ${code}`);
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
    icon: resolveIconPath("icon.ico"),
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

  mainWindow.on("closed", () => {
    mainWindow = null;
    if (processMonitorWindow && !processMonitorWindow.isDestroyed()) {
      processMonitorWindow.close();
    }
  });

  createAppTray();
  refreshTrayMenu();
  await mainWindow.loadURL(localUrl);
}

app.whenReady().then(startDesktopApp).catch((err) => {
  dialog.showErrorBox("Error fatal en NetworkStudio", err?.stack || String(err));
  killServerProc();
  app.quit();
});

app.on("before-quit", () => {
  isQuitting = true;
  if (appTray && !appTray.isDestroyed()) {
    appTray.destroy();
    appTray = null;
  }
  killServerProc();
});

app.on("window-all-closed", () => {
  isQuitting = true;
  if (appTray && !appTray.isDestroyed()) {
    appTray.destroy();
    appTray = null;
  }
  killServerProc();
  app.quit();
});

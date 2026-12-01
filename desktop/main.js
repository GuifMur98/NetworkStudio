const { app, BrowserWindow, Menu, shell, ipcMain, dialog } = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const net = require("node:net");
const http = require("node:http");
const { spawn, execSync } = require("node:child_process");

let mainWindow = null;
let serverProc = null;
let autoUpdater = null;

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

  ipcMain.handle("ns:check-updates", async () => {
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

  ipcMain.handle("ns:download-update", async () => {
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

async function startDesktopApp() {
  Menu.setApplicationMenu(null);
  setupUpdaterHandlers();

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

  await waitForServer(`${localUrl}/api/gns3/status`, 30000);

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
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  mainWindow.webContents.on("will-navigate", (event, targetUrl) => {
    if (!targetUrl.startsWith(localUrl)) {
      event.preventDefault();
      shell.openExternal(targetUrl);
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

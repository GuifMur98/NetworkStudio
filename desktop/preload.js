const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("networkstudioDesktop", {
  isDesktop: true,
  platform: process.platform,
  checkForUpdates: () => ipcRenderer.invoke("ns:check-updates"),
  downloadAndInstallUpdate: () => ipcRenderer.invoke("ns:download-update"),
  onUpdateStatus: (callback) => {
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on("ns:update-status", handler);
    return () => ipcRenderer.removeListener("ns:update-status", handler);
  },
  pickFolder: (defaultPath) => ipcRenderer.invoke("ns:pick-folder", defaultPath),
  showItemInFolder: (targetPath) => ipcRenderer.invoke("ns:show-in-folder", targetPath),
  startOvaBrowserDownload: (payload) => ipcRenderer.invoke("ns:ova-start-browser", payload),
  pauseOvaDownload: () => ipcRenderer.invoke("ns:ova-pause"),
  resumeOvaDownload: () => ipcRenderer.invoke("ns:ova-resume"),
  cancelOvaDownload: () => ipcRenderer.invoke("ns:ova-cancel"),
  onOvaProgress: (callback) => {
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on("ns:ova-progress", handler);
    return () => ipcRenderer.removeListener("ns:ova-progress", handler);
  },
  launchExternalConsole: (payload) => ipcRenderer.invoke("ns:launch-external-console", payload),
  getProcesses: () => ipcRenderer.invoke("ns:get-processes"),
  openProcessMonitor: () => ipcRenderer.invoke("ns:open-process-monitor"),
  focusMainWindow: (route) => ipcRenderer.invoke("ns:focus-main", route),
  copyText: (text) => ipcRenderer.invoke("ns:copy-text", text),
  quitAllProcesses: () => ipcRenderer.invoke("ns:quit-all"),
  onServerLog: (callback) => {
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on("ns:server-log", handler);
    return () => ipcRenderer.removeListener("ns:server-log", handler);
  },
});

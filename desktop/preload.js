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
});

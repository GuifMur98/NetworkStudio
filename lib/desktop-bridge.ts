export interface OvaProgressPayload {
  status: "idle" | "downloading" | "paused" | "completed" | "error" | "cancelled";
  filename?: string;
  savedPath?: string;
  downloadedBytes: number;
  totalBytes: number;
  percent: number;
  speedMbps: number;
  etaSeconds?: number | null;
  error?: string | null;
  canResume?: boolean;
}

export interface DesktopServerLogEntry {
  timestamp: string;
  stream: "stdout" | "stderr" | "system";
  line: string;
}

export interface DesktopProcessSnapshot {
  appName: string;
  appId: string;
  version: string;
  packaged: boolean;
  hiddenBackgroundProcesses: boolean;
  localUrl: string;
  port: number;
  mainProcess: {
    pid: number;
    title: string;
    executable: string;
    execPath: string;
  };
  serverProcess: {
    pid: number | null;
    title: string;
    executable: string;
    execPath: string;
    running: boolean;
    port: number;
    uptimeSeconds: number;
  };
  appMetrics: Array<{
    pid: number;
    type: string;
    name: string;
    cpuPercent: number;
    memoryMB: number;
  }>;
  activeWindows: Array<{
    id: number;
    title: string;
    visible: boolean;
    minimized: boolean;
  }>;
  recentLogs: DesktopServerLogEntry[];
}

export interface NetworkStudioDesktopBridge {
  isDesktop: boolean;
  platform: string;
  checkForUpdates: () => Promise<any>;
  downloadAndInstallUpdate: () => Promise<any>;
  onUpdateStatus?: (cb: (status: any) => void) => () => void;
  pickFolder?: (defaultPath?: string) => Promise<{ canceled: boolean; path?: string }>;
  showItemInFolder?: (targetPath: string) => Promise<{ ok: boolean }>;
  startOvaBrowserDownload?: (payload: {
    url: string;
    targetDir: string;
  }) => Promise<{ started: boolean; targetDir?: string; error?: string }>;
  pauseOvaDownload?: () => Promise<{ ok: boolean }>;
  resumeOvaDownload?: () => Promise<{ ok: boolean }>;
  cancelOvaDownload?: () => Promise<{ ok: boolean }>;
  onOvaProgress?: (cb: (payload: OvaProgressPayload) => void) => () => void;
  launchExternalConsole?: (payload: {
    host: string;
    port: number;
    consoleType?: string;
    nodeName?: string;
    commandTemplate?: string;
  }) => Promise<{ ok: boolean; mode?: string; error?: string }>;
  getProcesses?: () => Promise<DesktopProcessSnapshot | null>;
  openProcessMonitor?: () => Promise<{ ok: boolean }>;
  focusMainWindow?: (route?: string) => Promise<{ ok: boolean }>;
  copyText?: (text: string) => Promise<boolean>;
  quitAllProcesses?: () => Promise<{ ok: boolean }>;
  onServerLog?: (cb: (entry: DesktopServerLogEntry) => void) => () => void;
}

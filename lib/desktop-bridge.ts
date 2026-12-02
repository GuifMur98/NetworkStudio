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
}

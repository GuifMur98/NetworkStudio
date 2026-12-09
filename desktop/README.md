# desktop

## Overview
Electron desktop wrapper (`network-studio-desktop`) for NetworkStudio. It enforces single-instance execution, boots the bundled Next.js standalone server on a local loopback port, renders the application in a sandboxed `BrowserWindow`, manages GitHub-backed auto-updates via `electron-updater`, handles authenticated browser-assisted GNS3 VM `.ova` downloads, and launches external device consoles (PuTTY, custom CLI templates, or OS protocol handlers).

## Interface
- `[package.json:scripts]` — NPM lifecycle commands `start` (`electron .`), `pack` (`electron-builder --dir`), and `dist` (`electron-builder --win`).
- `[package.json:build]` — `electron-builder` packaging spec (`appId: com.networkstudio.app`, `productName: NetworkStudio`, `extraResources` from `staging/standalone`, `staging/content`, `staging/node-runtime`, Windows x64 `nsis` and `portable` targets, GitHub publish target `GuifMur98/NetworkStudio`).
- `[preload.js:networkstudioDesktop]` — Context-isolated bridge exposed on `window.networkstudioDesktop` providing `isDesktop`, `platform`, `checkForUpdates`, `downloadAndInstallUpdate`, `onUpdateStatus`, `pickFolder`, `showItemInFolder`, `startOvaBrowserDownload`, `pauseOvaDownload`, `resumeOvaDownload`, `cancelOvaDownload`, `onOvaProgress`, and `launchExternalConsole`.
- `[main.js:startDesktopApp]` — Main startup orchestrator: clears the application menu, registers updater and OVA/console IPC handlers, spawns `standalone/server.js`, waits for `/api/health`, and opens `mainWindow`.
- `[main.js:resolvePaths]` — Resolves `standaloneDir`, `contentDir`, `nodeBin`, and `dataRoot` for packaged (`process.resourcesPath`, `app.getPath("userData")`) vs development (`..`) runs.
- `[main.js:checkPortAvailable]` & `[main.js:pickPort]` — Binds to `127.0.0.1` on preferred port `3000`, falling back to OS-assigned ephemeral port `0`.
- `[main.js:waitForServer]` — Polls `${localUrl}/api/health` every `350` ms up to `30000` ms.
- `[main.js:killServerProc]` — Terminates the spawned Next.js server process (`taskkill /PID ... /T /F` on `win32`, `SIGTERM` otherwise).
- `[main.js:setupUpdaterHandlers]` & `[main.js:sendUpdateStatus]` — Hooks `electron-updater` events to emit `"ns:update-status"` and handles `"ns:check-updates"` / `"ns:download-update"`.
- `[main.js:setupOvaHandlers]` & `[main.js:sendOvaProgress]` — Registers IPC handlers `"ns:pick-folder"`, `"ns:show-in-folder"`, `"ns:ova-start-browser"`, `"ns:ova-pause"`, `"ns:ova-resume"`, `"ns:ova-cancel"`, and `"ns:launch-external-console"`, emitting `"ns:ova-progress"`.

## Invariants
- `[main.js:gotLock]` — Enforces single-instance execution via `app.requestSingleInstanceLock()`, exiting duplicate launches immediately and focusing/restoring `mainWindow` on `"second-instance"`.
- `[main.js:startDesktopApp]` — Requires `standalone/server.js` to exist on disk (`fs.existsSync(serverJs)`) and `/api/health` to answer within `30000` ms before loading `mainWindow`.
- `[main.js:mainWindow]` & `[main.js:ovaWindow]` — Require `contextIsolation: true` and `nodeIntegration: false`; `mainWindow` delegates new windows (`setWindowOpenHandler`) and off-origin navigations (`"will-navigate"`) to `shell.openExternal`.
- `[main.js:setupUpdaterHandlers]` — Keeps `autoUpdater.autoDownload = false` and rejects `"ns:check-updates"` / `"ns:download-update"` when `!app.isPackaged || !autoUpdater`.
- `[main.js:setupOvaHandlers]` — Rejects OVA download URLs without `http://` or `https://` and blocks concurrent downloads while `activeOvaItem` is active; `"ns:launch-external-console"` validates `host` against `/^[a-zA-Z0-9._:-]+$/` and `port` as an integer in `1..65535`.

## Side Effects
- `[main.js:startDesktopApp]` — Removes the application menu, creates `<dataRoot>/data` if missing, and spawns a hidden child Node process running `server.js` with `NODE_ENV=production`, `PORT`, `HOSTNAME=127.0.0.1`, `NETWORKSTUDIO_DATA_DIR`, `NETWORKSTUDIO_CONTENT_DIR`, and `NETWORKSTUDIO_PACKAGED`.
- `[main.js:setupOvaHandlers]` — Creates target directories (`~/Downloads/NetworkStudio-OVA` fallback), opens a persistent session `"persist:networkstudio-ova"` and `ovaWindow`, writes `.ova` files to disk, reveals paths via OS shell (`shell.showItemInFolder`, `shell.openPath`), spawns detached console tools (PuTTY or custom command template), or opens external protocol URIs (`telnet://`, `vnc://`, `spice://`, `http://`, `https://`).
- `[main.js:setupUpdaterHandlers]` — Contacts GitHub Releases for updates and triggers `killServerProc()` + `autoUpdater.quitAndInstall()` `1200` ms after `"update-downloaded"`.
- `[main.js:killServerProc]` — Force-terminates the local Next.js child server process on `"before-quit"`, `"window-all-closed"`, or fatal startup errors.

## Verification
- Run: `npm test`

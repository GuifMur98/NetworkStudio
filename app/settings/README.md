# Platform Settings Route (`app/settings`)

## Overview
Configuration management page for GNS3 server credentials and QEMU template repair, external console launcher preferences, AI provider/model selection (Ollama & Gemini), GitHub Release update checks/installs, and SQLite/`.env` portability.

## Interface
- `SettingsPage()` (default export client component) — loads and persists environment overrides, tests GNS3 and AI providers, manages updates, and exports backups `[page.tsx:SettingsPage]`

## Invariants
- `OVA_DOWNLOAD_URL` and `GITHUB_REPO` inputs are read-only `[page.tsx:SettingsPage]`.
- Secret inputs (`gns3Pass`, `geminiApiKey`) are omitted when blank and cleared from component state after saving `[page.tsx:handleSave]`.
- The `.env.local` sync checkbox (`syncEnvFile`) is only exposed when `!isPackaged` `[page.tsx:SettingsPage]`.

## Side Effects
- Fetches `/api/settings`, `/api/updates`, and `/api/assistant/config?discover=all` on mount `[page.tsx:loadConfig]`.
- Executes `POST /api/settings` (save, `test_gns3`, `reset_env`), `POST /api/gns3/templates` (`applyRepairs: true`), and `POST /api/assistant/config` (`discover`) `[page.tsx:handleSave,page.tsx:handleTestGns3,page.tsx:handleRepairTemplates,page.tsx:handleDetectOllama,page.tsx:handleDetectGemini,page.tsx:handleResetEnv]`.
- Reads and writes external console command templates via `getSavedExternalConsoleTemplate` and `saveExternalConsoleTemplate` `[page.tsx:SettingsPage,page.tsx:handleSave]`.
- Subscribes to `window.networkstudioDesktop?.onUpdateStatus`, invokes desktop update checks/installs, and copies values to `navigator.clipboard` `[page.tsx:SettingsPage,page.tsx:handleCheckUpdates,page.tsx:handleDesktopInstallUpdate,page.tsx:copyReadOnly]`.

## Verification
- Run: `npm test`

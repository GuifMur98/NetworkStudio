# First-Run Setup Wizard Route (`app/setup`)

## Overview
4-step onboarding wizard guiding users through local SQLite environment inspection, GNS3 server connection, QEMU template provisioning and GNS3 VM `.ova` downloading (cloud/LAN/Electron browser), and AI tutor provider configuration.

## Interface
- `SetupWizardPage()` (default export client component) — manages the 4-step setup flow, OVA download transport state, GNS3/AI probing, and final configuration persistence `[page.tsx:SetupWizardPage]`

## Invariants
- Steps 1–4 share state and complete by submitting `setupCompleted: true` before redirecting to `/` `[page.tsx:SetupWizardPage,page.tsx:handleFinish]`.
- `ovaUrl` cloud URL input is read-only `[page.tsx:SetupWizardPage]`.
- `handleStartOvaDownload` requires a non-empty URL and branches to `window.networkstudioDesktop.startOvaBrowserDownload` or `ovaWebFallbackUrl` when `/api/ova` returns `requiresInteractiveBrowser` `[page.tsx:handleStartOvaDownload]`.

## Side Effects
- Loads `/api/settings`, `/api/assistant/config?discover=all`, and `/api/ova?action=info` on mount; polls `/api/ova?action=progress` every 650ms while `ovaTransport === "backend"` and status is `downloading` or `paused` `[page.tsx:SetupWizardPage,page.tsx:refreshOvaInfo]`.
- Calls `POST /api/ova`, `POST /api/settings`, `POST /api/gns3/templates`, and `POST /api/assistant/config` `[page.tsx:handleStartOvaDownload,page.tsx:handlePauseOva,page.tsx:handleCancelOva,page.tsx:handleTestGns3,page.tsx:handleProvisionTemplates,page.tsx:handleDetectAi,page.tsx:handleFinish]`.
- Integrates with `window.networkstudioDesktop` (`onOvaProgress`, `pickFolder`, `startOvaBrowserDownload`, `pauseOvaDownload`, `resumeOvaDownload`, `cancelOvaDownload`, `showItemInFolder`), writes to `navigator.clipboard`, and navigates with `router.push("/")` + `router.refresh()` `[page.tsx:SetupWizardPage,page.tsx:handlePickOvaFolder,page.tsx:handleFinish]`.

## Verification
- Run: `npm test`

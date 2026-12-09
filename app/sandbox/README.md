# GNS3 Freeform Sandbox Studio (`app/sandbox`)

## Overview
Full-viewport 3-pane GNS3 visual topology IDE supporting project lifecycle management, drag-and-drop template placement, QEMU/IOU/Dynamips image upload and registration, interactive link wiring and filters, canvas drawings, undo/redo and auto-layout, multi-tab consoles, PCAP captures, GNS3/SQLite snapshots, and AI topology auditing.

## Interface
- `SandboxPage()` (default export client component) — orchestrates the left template/image dock, `<Gns3StudioCanvas>`, right inspector/CLI/snapshots/saved-topologies dock, and modal dialogs `[page.tsx:SandboxPage]`
- `STARTER_PRESETS` — quick-start GNS3 preset definitions (`ccna-free-3r`, `ccna-free-2s-2p`, `sec-free-fgt-cisco`, `ccnp-free-bgp-mpls`) `[page.tsx:STARTER_PRESETS]`
- `FALLBACK_OFFLINE_CATALOG` — local template catalog used when GNS3 is unreachable `[page.tsx:FALLBACK_OFFLINE_CATALOG]`

## Invariants
- Switches to `FALLBACK_OFFLINE_CATALOG` and local draft nodes/links/drawings (`draft-*`, `dn-*`) when GNS3 is offline or no `activeProjectId` exists, filtering out `draft-*` IDs before calling `/api/gns3/studio` `[page.tsx:loadCatalogAndProjects,page.tsx:handleAddTemplateAt,page.tsx:persistMoveUpdates,page.tsx:handleConnectPorts]`.
- Editing RAM and adapter count in the inline node inspector is disabled while `selectedNode.status === "started"`, and `handleSaveNodeInspector` also guards `consoleType` `[page.tsx:handleSaveNodeInspector,page.tsx:SandboxPage]`.
- Undo/redo position stacks are capped at 20 snapshots (`slice(-19)`) and keyboard shortcuts (`Ctrl+Z`/`Ctrl+Y`/`Ctrl+Shift+Z`) are suppressed inside `INPUT`, `TEXTAREA`, and `SELECT` elements `[page.tsx:handleMoveNodes,page.tsx:handleUndo,page.tsx:handleRedo,page.tsx:SandboxPage]`.

## Side Effects
- Loads catalog, projects, and saved SQLite topologies on mount via `/api/gns3/catalog`, `/api/gns3/projects`, and `/api/sandbox` `[page.tsx:loadCatalogAndProjects,page.tsx:loadSavedTopologies,page.tsx:openProjectSnapshot]`.
- Performs project, node, link, drawing, snapshot, image-upload, template-registration, capture, and config-backup mutations against `/api/gns3/projects`, `/api/gns3/studio`, `/api/gns3/node`, `/api/gns3/capture`, `/api/gns3/catalog`, `/api/gns3/deploy`, and `/api/gns3/backup` `[page.tsx:SandboxPage]`.
- Saves and deletes local topology snapshots via `POST`/`DELETE /api/sandbox` and requests AI topology audits via `POST /api/assistant` `[page.tsx:handleSaveSnapshotToSqlite,page.tsx:handleAnalyzeTopologyAi,page.tsx:SandboxPage]`.
- Triggers browser file downloads (`Blob`/`URL.createObjectURL`), copies `telnet` commands to `navigator.clipboard`, launches external consoles via `launchExternalConsole`, prompts/confirms via `window.confirm`/`window.prompt`, and registers a global `keydown` listener `[page.tsx:handleBackupConfigs,page.tsx:SandboxPage]`.

## Verification
- Run: `npm test`

# GNS3 Projects & Snapshots API (`/api/gns3/projects`)

## Overview
Next.js dynamic API route for listing, inspecting, importing, exporting, creating, duplicating, configuring, snapshotting, and deleting GNS3 projects.

## Interface
- `dynamic = "force-dynamic"` `[route.ts:dynamic]` — disables caching for live GNS3 project state.
- `GET(req: Request)` `[route.ts:GET]` — handles three modes based on `projectId` and `export=1`:
  - `projectId` + `export=1`: stops the project if needed and streams a `.gns3project` ZIP archive `[route.ts:GET]`.
  - `projectId`: opens the project if closed and returns `projects`, `projectMeta`, `snapshots`, `computes`, and a full topology `snapshot` (devices, mapped links, parsed SVG drawings) `[route.ts:GET]`.
  - No `projectId`: returns GNS3 `version` and all `projects` tagged with `isCurriculum` (`name.startsWith("networkstudio-lab-")`) `[route.ts:GET]`.
- `POST(req: Request)` `[route.ts:POST]` — supports `multipart/form-data` `.gns3project` import (generating a UUID via `crypto.randomUUID()`) and JSON actions: `"create"`, `"duplicate"`, `"close"`, `"start_all"`, `"stop_all"`, `"suspend_all"`, `"reload_all"`, `"update_project"`, `"create_snapshot"`, `"restore_snapshot"`, and `"delete_snapshot"` `[route.ts:POST]`.
- `DELETE(req: Request)` `[route.ts:DELETE]` — deletes a GNS3 project by `projectId` query parameter `[route.ts:DELETE]`.
- Internal helpers `buildProjectSnapshot` `[route.ts:buildProjectSnapshot]` and `parseDrawingSvgMeta` `[route.ts:parseDrawingSvgMeta]`.

## Invariants
- `GET` with `projectId` returns HTTP `404` if the project does not exist in GNS3, and `online: false` (HTTP `200`) if GNS3 is offline `[route.ts:GET]`.
- `POST` `"create"` rejects duplicate project names (case-insensitive) with HTTP `409` `[route.ts:POST]`.
- `DELETE` protects curriculum projects (`name.startsWith("networkstudio-lab-")`) with HTTP `403` unless `confirmCurriculum=1` is passed `[route.ts:DELETE]`.
- `POST` `multipart/form-data` requires `file instanceof File` (HTTP `400` otherwise) `[route.ts:POST]`.

## Side Effects
- Executes GNS3 REST API calls via `getGNS3Client()`: `checkStatus`, `getProjects`, `openProject`, `closeProject`, `createEmptyProject`, `duplicateProject`, `updateProject`, `deleteProject`, `startProject`, `stopProject`, `suspendProject`, `reloadProject`, `exportProject`, `importProject`, `getProjectNodes`, `getProjectLinks`, `getProjectDrawings`, `getComputes`, `getProjectSnapshots`, `createProjectSnapshot`, `restoreProjectSnapshot`, and `deleteProjectSnapshot` `[route.ts:GET]`, `[route.ts:POST]`, `[route.ts:DELETE]`.
- Stopping a project during `?export=1` mutates running node states on the GNS3 server `[route.ts:GET]`.

## Verification
- Run: `npm test`

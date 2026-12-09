# GNS3 Topology Studio API (`/api/gns3/studio`)

## Overview
Next.js dynamic API route backing the interactive topology canvas editor, handling node CRUD, batch node operations, link creation/filtering/deletion, SVG drawing annotations, and quick Telnet CLI config backups.

## Interface
- `dynamic = "force-dynamic"` `[route.ts:dynamic]` — disables caching for interactive topology mutations.
- `POST(req: Request)` `[route.ts:POST]` — requires `projectId` and `action` in JSON body and dispatches:
  - Nodes: `"add_node"`, `"update_node"`, `"move_nodes"`, `"duplicate_node"`, `"batch_node_action"` (`start`, `stop`, `suspend`, `reload`, `delete`, `lock`, `unlock`), `"delete_node"` `[route.ts:POST]`.
  - Links: `"add_link"`, `"update_link"`, `"delete_link"` `[route.ts:POST]`.
  - Drawings: `"add_drawing"`, `"update_drawing"`, `"delete_drawing"` `[route.ts:POST]`.
  - CLI Backup: `"backup_configs"` `[route.ts:POST]`.
- Internal helpers `escapeXml(str)` `[route.ts:escapeXml]` and `buildDrawingSvg(params)` `[route.ts:buildDrawingSvg]` — construct sanitized SVG markup for `"note"`, `"rect"`, `"ellipse"`, and `"line"` canvas drawings.

## Invariants
- Both `projectId` and `action` are mandatory (HTTP `400` if absent); unrecognized `action` returns HTTP `400` `[route.ts:POST]`.
- `"add_link"` checks port availability via `hasLinkPortConflict` and rejects conflicting ports with HTTP `409` `[route.ts:POST]`.
- `buildDrawingSvg` clamps text to `120` chars, XML-escapes special characters (`escapeXml`), validates `fill`/`stroke` via `sanitizeSvgColor`, and bounds `rect`/`ellipse` dimensions to `60..900` width and `40..700` height `[route.ts:buildDrawingSvg]`.
- `"backup_configs"` runs only on nodes with `status === "started"`, numeric `console`, and `(console_type || "telnet") === "telnet"` `[route.ts:POST]`.

## Side Effects
- Reads (`getProjectNodes`, `getTemplates`, `getProjectLinks`) and mutates nodes, links, and drawings on the remote GNS3 server via `getGNS3Client()` (`createNode`, `updateNode`, `duplicateNode`, `deleteNode`, `startNode`, `stopNode`, `suspendNode`, `reloadNode`, `createLink`, `updateLink`, `deleteLink`, `createDrawing`, `updateDrawing`, `deleteDrawing`) `[route.ts:POST]`.
- Opens Telnet TCP connections (`commandWaitMs = 1300` ms, `18000` ms overall socket timeout) via `runDeviceCommandsTelnet` during `"backup_configs"` `[route.ts:POST]`.

## Verification
- Run: `npm test`

# GNS3 Node Lifecycle API (`/api/gns3/node`)

## Overview
Next.js dynamic API route for executing lifecycle control actions (`start`, `stop`, `reload`, `suspend`) on an individual GNS3 node and returning its refreshed console and web URLs.

## Interface
- `dynamic = "force-dynamic"` `[route.ts:dynamic]` — disables static route caching.
- `POST(req: Request)` `[route.ts:POST]` — accepts JSON `{ projectId, nodeId, action }`, dispatches the node control action, fetches the updated node record, and returns `{ success: true, node }` with `nodeId`, `name`, `status`, `nodeType`, `consolePort`, `telnetUrl`, `webUrl`, and `webConsoleUrl` `[route.ts:POST]`.
- Internal helper `getHostMeta()` `[route.ts:getHostMeta]` — delegates to `getGns3HostMeta()` for `baseUrl` and `hostname`.

## Invariants
- Requires `projectId`, `nodeId`, and `action`; missing fields return HTTP `400` `[route.ts:POST]`.
- Allowed `action` values are strictly `"start"`, `"stop"`, `"reload"`, and `"suspend"`; any other value returns HTTP `400` `[route.ts:POST]`.

## Side Effects
- Sends node lifecycle mutations (`startNode`, `stopNode`, `reloadNode`, `suspendNode`) and reads node state (`getNode`) against the GNS3 server via `getGNS3Client()` `[route.ts:POST]`.

## Verification
- Run: `npm test`

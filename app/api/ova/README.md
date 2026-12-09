# OVA Download & Streaming API (`/api/ova`)

## Overview
Next.js Node.js runtime API route for inspecting disk space and local GNS3 VM `.ova` images, streaming local `.ova` files with HTTP Range support, and managing resumable background `.ova` downloads with pause/resume/cancel controls.

## Interface
- `runtime = "nodejs"` `[route.ts:runtime]` and `dynamic = "force-dynamic"` `[route.ts:dynamic]` — enforces Node.js filesystem/stream execution without static caching.
- `GET(req: NextRequest)` `[route.ts:GET]` — supports `?action=info` (default: disk space, local `.ova` inventory, active job state), `?action=progress` (current job state), and `?action=stream-local&file=...` (streams local `.ova` with `Accept-Ranges: bytes` / HTTP `206` support) `[route.ts:GET]`.
- `POST(req: NextRequest)` `[route.ts:POST]` — accepts `{ action?, url?, targetDir?, filename? }` supporting `"pause_download"`, `"cancel_download"`, `"resume_download"`, and `"start_download"` (default), spawning `runBackgroundDownload` asynchronously `[route.ts:POST]`.
- Internal constants & helpers: `MIN_RECOMMENDED_FREE_GB` (`45`), `DEFAULT_STATE` `[route.ts:DEFAULT_STATE]`, `globalKey` `[route.ts:globalKey]`, `getJobRuntime` `[route.ts:getJobRuntime]`, `getDefaultTargetDir` `[route.ts:getDefaultTargetDir]`, `getLocalOvaDir` `[route.ts:getLocalOvaDir]`, `listLocalOvas` `[route.ts:listLocalOvas]`, `resolveExistingAncestor` `[route.ts:resolveExistingAncestor]`, `getDiskSpaceInfo` `[route.ts:getDiskSpaceInfo]`, `sanitizeFilename` `[route.ts:sanitizeFilename]`, `parseFilenameFromDisposition` `[route.ts:parseFilenameFromDisposition]`, `parseContentRangeTotal` `[route.ts:parseContentRangeTotal]`, `runBackgroundDownload` `[route.ts:runBackgroundDownload]`.

## Invariants
- Only one download job may run at a time; starting while `state.status === "downloading"` returns HTTP `409` `[route.ts:POST]`.
- Validates download URLs via `isSafeHttpUrl` and restricts `targetDir` via `isAllowedOvaTargetDir` (HTTP `400` on invalid/empty URL, restricted directory, or `!res.ok` upstream HTTP `502`) `[route.ts:GET]`, `[route.ts:POST]`.
- Cloud portal hosts (`1drv.ms`, `onedrive.live.com`, `*.sharepoint.com`, `drive.google.com`, `mega.nz`) or upstream `text/html` responses return `{ ok: true, requiresInteractiveBrowser: true }` instead of downloading HTML `[route.ts:POST]`.
- Rejects downloads when free disk space is `< 1 GB` or smaller than remaining `totalBytes - resumeOffset` (HTTP `400`) `[route.ts:POST]`.
- `stream-local` validates Range headers against `total` file size, returning HTTP `416` on invalid ranges and HTTP `404` when no matching `.ova` exists `[route.ts:GET]`.
- `sanitizeFilename` strips path components and invalid characters and enforces a `.ova` suffix `[route.ts:sanitizeFilename]`.

## Side Effects
- Reads runtime configuration (`ovaDownloadUrl`) via `getRuntimeConfig()` `[route.ts:GET]`, `[route.ts:POST]`.
- Maintains singleton runtime state on `globalThis["__networkstudio_ova_job__"]` `[route.ts:getJobRuntime]`.
- Reads local `.ova` files from `NETWORKSTUDIO_OVA_DIR` or `public/OVA-GNS3` and checks disk space via `fs.statfsSync` `[route.ts:getLocalOvaDir]`, `[route.ts:getDiskSpaceInfo]`.
- Creates target directories (`fs.mkdirSync`), writes `.part` files (`fs.createWriteStream`), renames completed files to `finalPath`, and unlinks `.part` files on cancellation `[route.ts:runBackgroundDownload]`, `[route.ts:POST]`.
- Performs outbound HTTP `fetch` downloads using `AbortController` and optional `Range` headers `[route.ts:POST]`.

## Verification
- Run: `npm test`

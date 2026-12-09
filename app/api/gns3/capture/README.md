# GNS3 Link Capture API (`/api/gns3/capture`)

## Overview
Next.js dynamic API route for controlling GNS3 link packet captures (start/stop) and inspecting or downloading captured PCAP streams.

## Interface
- `dynamic = "force-dynamic"` `[route.ts:dynamic]` — disables static caching for live capture operations.
- `GET(req: Request)` `[route.ts:GET]` — reads `projectId`, `linkId`, and optional `mode` (`"inspect"` default or `"download"`) query parameters; downloads the link PCAP from GNS3 and returns either raw `application/vnd.tcpdump.pcap` bytes (`mode === "download"`) or parsed packet summaries (`parsePcapBuffer(buf, 250)`) `[route.ts:GET]`.
- `POST(req: Request)` `[route.ts:POST]` — accepts JSON `{ projectId, linkId, action = "start", captureFileName }` supporting `"start"` and `"stop"` capture actions via the GNS3 client `[route.ts:POST]`.

## Invariants
- Both `GET` and `POST` require `projectId` and `linkId`, returning HTTP `400` if either is missing `[route.ts:GET]`, `[route.ts:POST]`.
- `GET` packet inspection caps parsed packets at `250` via `parsePcapBuffer(buf, 250)` and sets `Cache-Control: no-store` on PCAP file downloads `[route.ts:GET]`.
- `POST` treats GNS3 `"already active"` / `"409"` errors on `"start"` and `"not active"` / `"409"` errors on `"stop"` as idempotent success responses (`alreadyActive: true` / `alreadyStopped: true`) `[route.ts:POST]`.
- Any `POST` `action` other than `"start"` or `"stop"` returns HTTP `400` `[route.ts:POST]`.

## Side Effects
- Executes GNS3 API network requests via `getGNS3Client()`: `downloadLinkPcap`, `startLinkCapture`, and `stopLinkCapture` `[route.ts:GET]`, `[route.ts:POST]`.
- Starts or stops remote packet capture processes on GNS3 server links during `POST` `[route.ts:POST]`.

## Verification
- Run: `npm test`

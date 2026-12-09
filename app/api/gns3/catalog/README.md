# GNS3 Catalog API (`/api/gns3/catalog`)

## Overview
Next.js dynamic API route that inspects GNS3 emulator images and registered templates across connected compute nodes, uploads binary image files, and registers, updates, or deletes GNS3 appliance templates.

## Interface
- `dynamic = "force-dynamic"` `[route.ts:dynamic]` — forces dynamic evaluation on each request.
- `GET()` `[route.ts:GET]` — checks GNS3 server status, enumerates connected computes (ensuring `"local"` is included), fetches `qemu`, `iou`, `dynamips`, and `docker` image lists per compute, and evaluates catalog coverage via `evaluateTemplatesCatalog` `[route.ts:GET]`.
- `POST(req: Request)` `[route.ts:POST]` — handles two request formats:
  - `multipart/form-data`: uploads an image file (`qemu`, `iou`, or `dynamips`, defaulting to `qemu`) to GNS3 and optionally auto-registers a template when `autoRegister !== "0"` `[route.ts:POST]`.
  - JSON body actions: `"update_template"`, `"delete_template"`, `"register_all"`, or default `"register"` for a single image across `qemu`, `iou`, `dynamips`, or `docker` `[route.ts:POST]`.
- Internal helper `buildTemplatePayload(params)` `[route.ts:buildTemplatePayload]` — builds emulator-specific GNS3 template creation payloads using `inferImagePreset` defaults (`ram >= 64`, `adapters` clamped to `1..32` or `2..16` for IOU / `1..16` for Docker, `.iso` CD-ROM vs VirtIO disk for QEMU).

## Invariants
- If the GNS3 server is offline in `GET`, returns HTTP `200` with `{ online: false, catalog: [], unregisteredImages: [] }` rather than throwing `[route.ts:GET]`.
- `computeIds` in `GET` always includes `"local"` and filters out computes where `connected === false` `[route.ts:GET]`.
- Single-image registration (`POST` JSON default action) verifies case-insensitively that `filename` exists on the target compute for the chosen emulator, returning HTTP `400` if absent `[route.ts:POST]`.
- `multipart/form-data` upload validates `file instanceof File` (HTTP `400`) and restricts emulator to `"iou"`, `"dynamips"`, or `"qemu"` `[route.ts:POST]`.

## Side Effects
- Makes GNS3 HTTP API calls via `getGNS3Client()`: `checkStatus`, `getTemplates`, `getComputes`, `getEmulatorImages`, `uploadEmulatorImage`, `createTemplate`, `updateTemplate`, and `deleteTemplate` `[route.ts:GET]`, `[route.ts:POST]`.
- Uploads image binaries to GNS3 compute storage and mutates registered GNS3 templates on `POST` `[route.ts:POST]`.

## Verification
- Run: `npm test`

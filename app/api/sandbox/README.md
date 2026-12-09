# Custom Topologies Sandbox API (`/api/sandbox`)

## Overview
Next.js dynamic API route for managing user-created sandbox network topologies stored in SQLite and listing available GNS3 templates when the GNS3 server is online.

## Interface
- `dynamic = "force-dynamic"` `[route.ts:dynamic]` — prevents caching of saved topologies and live GNS3 templates.
- `GET()` `[route.ts:GET]` — queries all rows from `custom_topologies` ordered by `updated_at DESC`, parses `devices_json` and `links_json`, and optionally fetches GNS3 templates if `checkStatus().online` is true `[route.ts:GET]`.
- `POST(req: Request)` `[route.ts:POST]` — validates `{ slug?, title, devices, links? }`, normalizes a URL-safe slug, and upserts the topology into `custom_topologies` `[route.ts:POST]`.
- `DELETE(req: Request)` `[route.ts:DELETE]` — deletes a custom topology from `custom_topologies` by `?slug=...` `[route.ts:DELETE]`.

## Invariants
- `POST` requires non-empty `title` and a non-empty `devices` array (HTTP `400` otherwise) `[route.ts:POST]`.
- Normalized `slug` is lowercased, restricted to `[a-z0-9-]`, trimmed of leading/trailing hyphens, and capped at `48` chars (falling back to `topo-${Date.now()}`) `[route.ts:POST]`.
- `DELETE` requires query param `slug` (HTTP `400` if missing) `[route.ts:DELETE]`.
- `GET` swallows GNS3 connectivity errors and returns `templates: []` without failing topology retrieval `[route.ts:GET]`.

## Side Effects
- Reads, upserts, and deletes rows in SQLite table `custom_topologies` via `getDb()` `[route.ts:GET]`, `[route.ts:POST]`, `[route.ts:DELETE]`.
- On `GET`, probes the GNS3 server via `getGNS3Client()` (`checkStatus`, `getTemplates`) `[route.ts:GET]`.

## Verification
- Run: `npm test`

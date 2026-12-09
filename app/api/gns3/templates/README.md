# GNS3 Templates Provision & Repair API (`/api/gns3/templates`)

## Overview
Next.js dynamic API route that verifies and optionally auto-repairs required NetworkStudio appliance templates on either the active GNS3 server or a custom-supplied GNS3 endpoint.

## Interface
- `dynamic = "force-dynamic"` `[route.ts:dynamic]` — forces dynamic verification on each call.
- `GET()` `[route.ts:GET]` — runs `provisionAndVerifyGns3Templates(getGNS3Client(), false)` in read-only verification mode `[route.ts:GET]`.
- `POST(req: Request)` `[route.ts:POST]` — optionally constructs a temporary `GNS3Client` from `{ gns3Host, gns3User, gns3Pass }` (falling back to `getRuntimeConfig()`) and executes `provisionAndVerifyGns3Templates(client, body.applyRepairs !== false)` `[route.ts:POST]`.

## Invariants
- `GET` never applies repairs (`applyRepairs = false`), whereas `POST` defaults to applying repairs unless `body.applyRepairs === false` `[route.ts:GET]`, `[route.ts:POST]`.
- Custom `gns3Host` values without an `http://` or `https://` scheme are normalized with `http://` `[route.ts:POST]`.
- Unhandled errors return HTTP `500` with `{ online: false, results: [], error }` `[route.ts:GET]`, `[route.ts:POST]`.

## Side Effects
- Performs HTTP requests against GNS3 (`getGNS3Client()` or an ad-hoc `GNS3Client`) via `provisionAndVerifyGns3Templates` `[route.ts:GET]`, `[route.ts:POST]`.
- On `POST` (with `applyRepairs !== false`), may create or repair GNS3 templates on the target GNS3 server `[route.ts:POST]`.

## Verification
- Run: `npm test`

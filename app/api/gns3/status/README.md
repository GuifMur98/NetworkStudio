# GNS3 Status API (`/api/gns3/status`)

## Overview
Next.js dynamic API route providing a lightweight health and inventory check for the configured GNS3 server, returning version, template summaries, and project count.

## Interface
- `dynamic = "force-dynamic"` `[route.ts:dynamic]` — forces live probing on every request.
- `GET()` `[route.ts:GET]` — probes `getGNS3Client().checkStatus()` and, when online, fetches templates and projects, returning `{ online, version, host, templatesCount, templates, projectsCount }` (or `{ online: false, error, host }`) `[route.ts:GET]`.

## Invariants
- Always responds with HTTP status `200` (even when GNS3 is unreachable or throws an error), encoding connectivity via the `online` boolean `[route.ts:GET]`.
- `host` is derived from `getGns3HostMeta().baseUrl` `[route.ts:GET]`.

## Side Effects
- Performs outbound HTTP calls to the GNS3 server via `getGNS3Client()` (`checkStatus`, `getTemplates`, `getProjects`) `[route.ts:GET]`.

## Verification
- Run: `npm test`

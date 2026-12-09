# GNS3 Lab Evaluation API (`/api/gns3/evaluate`)

## Overview
Next.js dynamic API route that grades a curriculum lab against its defined verification checks using live Telnet device output or fallback manual configurations, then persists progress and scores in SQLite.

## Interface
- `dynamic = "force-dynamic"` `[route.ts:dynamic]` — ensures evaluation always runs against current lab state.
- `POST(req: Request)` `[route.ts:POST]` — accepts JSON `{ labSlug, manualConfigs?, configs? }`, loads the lab definition via `getLab(labSlug)`, collects CLI outputs from started GNS3 nodes (or `manualConfigs`), evaluates `contains`, `regex`, and `anyOf` assertions per `LabCheck`, persists progress, and returns `{ labSlug, completed, passed, percentage, earnedPoints, totalPoints, results }` `[route.ts:POST]`.
- Internal helper `getHostOnly()` `[route.ts:getHostOnly]` — retrieves the configured GNS3 hostname via `getGns3HostMeta().hostname`.

## Invariants
- Requires `labSlug` (HTTP `400` if missing) and a matching curriculum lab from `getLab(labSlug)` (HTTP `404` if not found) `[route.ts:POST]`.
- A check passes only when `missingContains`, `missingRegex`, and `missingAnyOf` are all empty AND `devOutput.trim().length > 0` `[route.ts:POST]`.
- Overall `completed` / `passed` requires `percentage >= 80` (with `totalPoints === 0` defaulting to `100%`) `[route.ts:POST]`.
- Persisted `lab_progress` preserves prior completion (`MAX(lab_progress.completed, excluded.completed)` and `MAX(lab_progress.checks_score, excluded.checks_score)`) while incrementing `attempts` `[route.ts:POST]`.

## Side Effects
- Queries GNS3 project `networkstudio-${labSlug}` (`getProjects`, `openProject`, `getProjectNodes`) via `getGNS3Client()`; falls back gracefully to `manualConfigs` if GNS3 is unreachable `[route.ts:POST]`.
- Opens parallel Telnet sessions (one per device) to started nodes via `runDeviceCommandsTelnet` `[route.ts:POST]`.
- Upserts grading results and score history into SQLite table `lab_progress` via `getDb()` `[route.ts:POST]`.

## Verification
- Run: `npm test`

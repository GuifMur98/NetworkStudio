# Health Check API (`/api/health`)

## Overview
Lightweight Next.js dynamic health-check endpoint reporting process readiness, packaged runtime status, and Node.js uptime.

## Interface
- `dynamic = "force-dynamic"` `[route.ts:dynamic]` — prevents static caching so uptime is always live.
- `GET()` `[route.ts:GET]` — returns JSON `{ ok: true, packaged, uptimeSeconds }` `[route.ts:GET]`.

## Invariants
- `packaged` is `true` strictly when `process.env.NETWORKSTUDIO_PACKAGED === "1"` `[route.ts:GET]`.
- `uptimeSeconds` is rounded to the nearest integer via `Math.round(process.uptime())` `[route.ts:GET]`.

## Side Effects
- None (`GET` reads `process.env.NETWORKSTUDIO_PACKAGED` and `process.uptime()` only) `[route.ts:GET]`.

## Verification
- Run: `npm test`

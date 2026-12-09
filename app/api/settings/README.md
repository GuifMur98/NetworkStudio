# Runtime Settings & Backup API (`/api/settings`)

## Overview
Next.js dynamic API route for reading public runtime configuration, downloading SQLite DB or `.env` backups, testing GNS3 connectivity, resetting settings to environment defaults, and saving runtime settings.

## Interface
- `dynamic = "force-dynamic"` `[route.ts:dynamic]` — disables caching for live settings and backup downloads.
- `GET(req: Request)` `[route.ts:GET]` — handles `?download=db` (flushes WAL and streams `networkstudio-backup.db`), `?download=env` (exports masked `networkstudio.env.txt`), or returns `getPublicRuntimeConfig()` JSON `[route.ts:GET]`.
- `POST(req: Request)` `[route.ts:POST]` — handles `action === "test_gns3"` (tests connectivity with provided or stored credentials), `action === "reset_env"` (resets settings and GNS3 client cache), or default `"save"` (`saveRuntimeConfig(body)` + cache reset) `[route.ts:POST]`.

## Invariants
- `?download=db` creates a temporary SQLite backup via `db.backup(tmpPath)` and deletes `gns3_pass` and `gemini_api_key` from `user_settings` before streaming `[route.ts:GET]`.
- `?download=env` always redacts `GNS3_PASS` as `********` `[route.ts:GET]`.
- `POST` `"test_gns3"` normalizes `gns3Host` via `normalizeHostUrl`, validates with `isSafeHttpUrl`, and preserves existing `gns3Pass` only when `isSameOriginUrl(testHost, current.gns3Host)` is true and `clearGns3Pass` is falsy `[route.ts:POST]`.
- Both `"reset_env"` and default `"save"` invalidate the cached GNS3 client via `resetGNS3ClientCache()` `[route.ts:POST]`.

## Side Effects
- Runs `WAL` checkpoint (`db.pragma("wal_checkpoint(TRUNCATE)")`), writes a temporary redacted SQLite backup in `os.tmpdir()`, and unlinks temp files in `finally` on `?download=db` `[route.ts:GET]`.
- Reads/mutates runtime configuration and `.env` synchronization via `getRuntimeConfig`, `getPublicRuntimeConfig`, `saveRuntimeConfig`, and `resetSettingsToEnvDefaults`, and resets cached GNS3 client state via `resetGNS3ClientCache()` `[route.ts:GET]`, `[route.ts:POST]`.
- Performs outbound HTTP requests to the target GNS3 server (`checkStatus`, `getTemplates`) during `action === "test_gns3"` `[route.ts:POST]`.

## Verification
- Run: `npm test`

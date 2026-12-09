# Application Updates Check API (`/api/updates`)

## Overview
Next.js dynamic API route that checks GitHub Releases (with fallback to GitHub Tags) for newer versions of NetworkStudio using SemVer comparison and an in-memory 10-minute TTL cache.

## Interface
- `dynamic = "force-dynamic"` `[route.ts:dynamic]` — disables Next.js route caching in favor of custom TTL caching.
- `GET(req: Request)` `[route.ts:GET]` — reads local `package.json` version and `githubRepo` from `getRuntimeConfig()`, returns cached data if within `10` minutes (unless `?force=1`), or queries GitHub `releases/latest` then `tags`, returning `{ repo, currentVersion, latestVersion, updateAvailable, releaseName, releaseNotes, publishedAt, releaseUrl, downloadUrl, downloadSizeMb?, source, cached?, error? }` `[route.ts:GET]`.
- Internal helpers: `UPDATES_CACHE_TTL_MS` (`600000` ms), `updatesCache` (`Map`), `readAppVersion` `[route.ts:readAppVersion]`, `compareSemver` `[route.ts:compareSemver]`.

## Invariants
- Cache entries expire after `10 * 60 * 1000` ms and are keyed by `${repo}@${currentVersion}`; `?force=1` bypasses the cache `[route.ts:GET]`.
- `compareSemver` compares 3 numeric `major.minor.patch` segments after stripping any leading `v` `[route.ts:compareSemver]`.
- GitHub fetch failures or missing releases/tags fall back to HTTP `200` responses with `updateAvailable: false` and `source: "github-tags" | "offline-fallback" | "error"` `[route.ts:GET]`.
- Windows installer selection prioritizes assets matching `/setup.*\.exe$/i` before falling back to any `/\.exe$/i` asset `[route.ts:GET]`.

## Side Effects
- Reads `package.json` from `process.cwd()` via `fs.readFileSync` `[route.ts:readAppVersion]`.
- Mutates module-scoped in-memory `updatesCache` on successful `releases/latest` lookups `[route.ts:GET]`.
- Makes outbound HTTP requests (`5000` ms timeout) to `https://api.github.com/repos/${repo}/releases/latest` and `/tags` `[route.ts:GET]`.

## Verification
- Run: `npm test`

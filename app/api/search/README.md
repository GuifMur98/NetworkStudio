# Global Search Index API (`/api/search`)

## Overview
Next.js dynamic API route that builds and returns the unified search index across platform tools, CCNA modules/lessons, CCNA labs, multi-track lessons/labs, and technical manuals.

## Interface
- `dynamic = "force-dynamic"` `[route.ts:dynamic]` — builds the index dynamically per request.
- `SearchEntry` `[route.ts:SearchEntry]` — exported TypeScript interface `{ title, href, kind: "lesson" | "lab" | "manual" | "tool", badge }`.
- `GET()` `[route.ts:GET]` — combines static tool entries with items from `getAllModules()`, `getAllLabs()`, `getAllTracks()`, and `getAllManuals()`, returning `{ items: SearchEntry[] }` `[route.ts:GET]`.

## Invariants
- Every returned item conforms to `SearchEntry` with `kind` in `"lesson" | "lab" | "manual" | "tool"` and a concrete app `href` `[route.ts:SearchEntry]`, `[route.ts:GET]`.

## Side Effects
- Reads curriculum and manual content via `getAllModules`, `getAllLabs`, `getAllTracks`, and `getAllManuals` (`@/lib/content`) `[route.ts:GET]`.

## Verification
- Run: `npm test`

# Specialization Track Overview (`app/tracks/[trackSlug]`)

## Overview
Dynamic App Router server page displaying a specialization track's hero summary, completion counters, OS/environment notes, and module-grouped lessons and GNS3 labs.

## Interface
- `dynamic = "force-dynamic"` `[page.tsx:dynamic]`
- `TrackDetailPage({ params })` (default export async Server Component) — loads `getTrack(trackSlug)` and SQLite progress, rendering module lessons and lab cards `[page.tsx:TrackDetailPage]`
- Subdirectories:
  - `labs`: [./labs/README.md](./labs/README.md) — Dynamic track GNS3 lab studio routes
  - `study`: [./study/README.md](./study/README.md) — Dynamic track guided lesson routes

## Invariants
- Calls `notFound()` when `getTrack(trackSlug)` returns falsy `[page.tsx:TrackDetailPage]`.
- Forces dynamic rendering (`dynamic = "force-dynamic"`) `[page.tsx:dynamic]`.
- Sorts modules ascending by `order` and omits modules that have both zero labs and zero lessons `[page.tsx:TrackDetailPage]`.

## Side Effects
- Queries local SQLite synchronously via `getDb()` (`lab_progress`, `lesson_progress`), falling back to empty completion sets on error `[page.tsx:TrackDetailPage]`.

## Verification
- Run: `npm test`

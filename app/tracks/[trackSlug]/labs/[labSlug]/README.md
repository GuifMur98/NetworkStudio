# Track Lab Studio (`/tracks/[trackSlug]/labs/[labSlug]`)

## Overview
Dynamic server route that loads a specialized track and one of its GNS3 labs and renders the shared `LabClientStudio` workbench with track-scoped breadcrumbs and prev/next navigation.

## Interface
- `[page.tsx:dynamic]` — Route segment config set to `"force-dynamic"`.
- `[page.tsx:TrackLabStudioPage]` — Async server page component resolving `trackSlug` and `labSlug`, returning `notFound()` if either is missing, and rendering `LabClientStudio` imported from `@/app/ccna/labs/[labSlug]/LabClientStudio`.

## Invariants
- `[page.tsx:TrackLabStudioPage]` — Invokes `notFound()` when `getTrack(trackSlug)` or `getTrackLab(trackSlug, labSlug)` returns null/undefined.

## Side Effects
- `[page.tsx:TrackLabStudioPage]` — Reads track and lab definitions via `getTrack` and `getTrackLab` from `@/lib/content`.

## Verification
- Run: `npm test`

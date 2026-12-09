# CCNA 200-301 Track (`/ccna`)

## Overview
Core Cisco CCNA 200-301 v1.1 curriculum hub combining server-loaded modules and labs with a client-side filterable overview (`CCNAClientView`) and child routes for guided lessons and GNS3 labs.

## Interface
- `[page.tsx:metadata]` — Next.js static route metadata (`title`, `description`) for the CCNA track page.
- `[page.tsx:dynamic]` — Route segment config set to `"force-dynamic"`.
- `[page.tsx:CCNAPage]` — Server page component loading `getAllModules()` and `getAllLabs()` and rendering `<CCNAClientView modules={modules} labs={labs} />`.
- `[CCNAClientView.tsx:CCNAClientView]` — Client component (`"use client"`) providing text search, module selector pills, completion status filter (`all`, `pending`, `completed`), and links to `/ccna/study/[moduleSlug]/[lessonSlug]` and `/ccna/labs/[labSlug]`.
- Subdirectory: `[./labs/README.md](./labs/README.md)` — CCNA GNS3 lab routes.
- Subdirectory: `[./study/README.md](./study/README.md)` — CCNA guided study module and lesson routes.

## Invariants
- `[page.tsx:dynamic]` — Forces per-request server rendering (`"force-dynamic"`).
- `[CCNAClientView.tsx:CCNAClientView]` — Identifies completed labs by `completed === 1 || status === "completed"` and completed lessons by `${module_slug}/${lesson_slug}` with `completed === 1`.

## Side Effects
- `[page.tsx:CCNAPage]` — Reads CCNA curriculum modules and labs via `getAllModules()` and `getAllLabs()` from `@/lib/content`.
- `[CCNAClientView.tsx:useEffect]` — Fetches `GET /api/progress` on mount to highlight completed lessons and labs.

## Verification
- Run: `npm test`

# Technical Manuals Library (`app/manuals`)

## Overview
Reference manual library index and search/category filter view, paired with individual syntax-highlighted manual reader pages.

## Interface
- `metadata` — static Next.js route metadata `[page.tsx:metadata]`
- `dynamic = "force-dynamic"` `[page.tsx:dynamic]`
- `ManualsIndexPage()` (default export server component) — loads `getAllManuals()` and renders `<ManualsClientView>` `[page.tsx:ManualsIndexPage]`
- `ManualsClientView({ manuals })` — client search and category filter grid linking to `/manuals/${m.slug}` `[ManualsClientView.tsx:ManualsClientView]`
- Subdirectories:
  - `[slug]`: [./[slug]/README.md](./[slug]/README.md) — Dynamic manual reader route

## Invariants
- Forces dynamic server rendering (`dynamic = "force-dynamic"`) `[page.tsx:dynamic]`.
- Derives category filter tabs and counts dynamically from `manuals`, always prefixed with `"Todos"` `[ManualsClientView.tsx:ManualsClientView]`.

## Side Effects
- None `[page.tsx:ManualsIndexPage,ManualsClientView.tsx:ManualsClientView]`.

## Verification
- Run: `npm test`

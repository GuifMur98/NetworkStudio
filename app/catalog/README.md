# Certification & Track Catalog Route (`app/catalog`)

## Overview
Dynamic App Router server page presenting all certification tracks (CCNA 200-301, CCNA Security, CCNP ENCOR/SPCOR, FortiGate, GNU/Linux RHCSA, Kali Linux) with live lesson/lab counts and quick links to platform utilities.

## Interface
- `dynamic = "force-dynamic"` `[page.tsx:dynamic]`
- `metadata` — static Next.js route metadata `[page.tsx:metadata]`
- `CatalogPage()` (default export server component) — aggregates modules, labs, manuals, and tracks from `@/lib/content` `[page.tsx:CatalogPage]`

## Invariants
- Forces dynamic server rendering (`dynamic = "force-dynamic"`) so curriculum counts reflect current content files `[page.tsx:dynamic]`.
- Computes per-track module, lesson, and lab counts dynamically via `countTrack` from `getAllTracks()` `[page.tsx:CatalogPage]`.

## Side Effects
- None `[page.tsx:CatalogPage]`.

## Verification
- Run: `npm test`

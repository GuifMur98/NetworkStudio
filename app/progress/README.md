# Study Progress & Telemetry Route (`app/progress`)

## Overview
Dynamic server-rendered analytics dashboard summarizing lesson completions, GNS3 lab pass rates, IPv4 subnetting accuracy/streaks, recent exam simulator attempts, per-module CCNA progress, multi-track progress, and live infrastructure health (`InfraHealthCard`).

## Interface
- `dynamic = "force-dynamic"` `[page.tsx:dynamic]`
- `ProgressPage()` (default export server component) — queries SQLite progress tables and curriculum content to render KPI cards, module/track progress bars, and exam attempt history `[page.tsx:ProgressPage]`

## Invariants
- Forces dynamic server rendering (`dynamic = "force-dynamic"`) to always reflect the latest SQLite state `[page.tsx:dynamic]`.
- Counts a lesson as completed when `completed === 1` and a lab as completed when `completed === 1 || status === "completed"`, falling back to zeroed `subnetRow` metrics if `subnet_stats` row `id = 1` is absent `[page.tsx:ProgressPage]`.

## Side Effects
- Queries local SQLite synchronously via `getDb()` (`lesson_progress`, `lab_progress`, `exam_attempts`, `subnet_stats`) on page render `[page.tsx:ProgressPage]`.
- Delegates client-side infrastructure health polling to `<InfraHealthCard />` `[page.tsx:ProgressPage]`.

## Verification
- Run: `npm test`

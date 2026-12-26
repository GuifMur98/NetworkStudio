# app

## Overview
Next.js App Router application root defining the global layout, self-hosted typography, NOC home dashboard, global error/loading/404 boundaries, and all UI route segments and backend API route handlers.

## Interface
- `[layout.tsx:RootLayout]` Root Server Component wrapping all routes in `<html lang="es" className="dark">` with self-hosted fonts (`PlusJakartaSans.woff2`, `IBMPlexSans.woff2`, `JetBrainsMono.woff2`) and `AppShell`.
- `[layout.tsx:metadata]` Global page `<title>` and `<meta name="description">`.
- `[layout.tsx:dynamic]` / `[page.tsx:dynamic]` Exports `dynamic = "force-dynamic"` on root layout and dashboard.
- `[page.tsx:HomePage]` NOC home dashboard Server Component rendering global study telemetry, KPI strip, featured CCNA labs, CCNA modules, specialization track cards, and AI Tutor banner.
- `[error.tsx:GlobalError]` Client Component (`"use client"`) global error boundary exposing retry (`reset()`), NOC home, and settings recovery links.
- `[loading.tsx:GlobalLoading]` Global loading skeleton UI.
- `[not-found.tsx:NotFoundPage]` Global 404 fallback page with links to `/`, `/catalog`, and `/ccna`.
- `./api/README.md` — Backend API route handlers (`/api/assistant`, `/api/gns3/*`, `/api/health`, `/api/ova`, `/api/progress`, `/api/sandbox`, `/api/search`, `/api/settings`, `/api/updates`).
- `./assistant/README.md` — AI technical tutor chat UI (`/assistant`).
- `./calculators/README.md` — 8-in-1 IPv4/IPv6 network calculators route (`/calculators`).
- `./catalog/README.md` — Full certification tracks and tools catalog (`/catalog`).
- `./ccna/README.md` — CCNA 200-301 curriculum hub (`/ccna`), study modules, and GNS3 labs.
- `./exam/README.md` — Certification exam and flashcard simulators (`/exam/ccna`).
- `./manuals/README.md` — Technical manuals library and Markdown reader (`/manuals`).
- `./monitor/page.tsx` — Redirección directa hacia la vista integrada de procesos y consola en `/settings#procesos`.
- `./practice/README.md` — Interactive practice drills (`/practice/subnetting`).
- `./progress/README.md` — Global study analytics and infrastructure health (`/progress`).
- `./sandbox/README.md` — Visual GNS3 Studio IDE (`/sandbox`).
- `./settings/README.md` — Runtime `.env`/SQLite settings, backups, and updates UI (`/settings`).
- `./setup/README.md` — 4-step onboarding setup wizard and `.ova` download UI (`/setup`).
- `./tracks/README.md` — Specialization certification tracks (`/tracks/[trackSlug]`).

## Invariants
- `[layout.tsx:RootLayout]` Computes `appVersion`, `totalLessons`, `totalLabs`, `totalManuals`, `totalExamQuestions`, `ccnaLessons`, `ccnaLabs`, and per-track counts from `@/lib/content` (`getPlatformTotals`, `getAllTracks`, `getCCNAExam`, `getTrackExams`) and `package.json`, passing them to `AppShell`.
- `[layout.tsx:dynamic]` / `[page.tsx:dynamic]` Both root layout and home page force dynamic server rendering (`"force-dynamic"`).
- `[page.tsx:HomePage]` Clamps `globalPct` to `[0, 100]` and catches SQLite read errors so the home dashboard still renders when the database is empty or unavailable.

## Side Effects
- `[page.tsx:HomePage]` Queries SQLite synchronously via `getDb()` (`lesson_progress`, `lab_progress`, `exam_attempts`).

## Verification
- Run: `npm test` (`tests/core.test.mjs` + `tests/security-api.test.mjs`) and `npx tsc --noEmit`

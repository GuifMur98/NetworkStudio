# User Progress API (`/api/progress`)

## Overview
Next.js dynamic API route that aggregates curriculum completion metrics from SQLite and records user progress across lessons, lab task checklists, subnetting practice streaks, and exam attempts.

## Interface
- `dynamic = "force-dynamic"` `[route.ts:dynamic]` — ensures progress queries always reflect current database state.
- `GET()` `[route.ts:GET]` — combines `getPlatformTotals()` with SQLite rows from `lesson_progress`, `lab_progress`, the latest 5 `exam_attempts`, and `subnet_stats` (`id = 1`) into `{ overall, lessons, labs, recentExams, subnetStats }` `[route.ts:GET]`.
- `POST(req: Request)` `[route.ts:POST]` — accepts `{ type, payload }` supporting four record types: `"lesson"`, `"lab_tasks"`, `"subnet"`, and `"exam"` `[route.ts:POST]`.

## Invariants
- `lesson` upserts keep monotonic progress (`MAX(lesson_progress.completed, ...)` and `MAX(lesson_progress.quiz_score, ...)`) `[route.ts:POST]`.
- `lab_tasks` preserves `'completed'` status if `lab_progress.completed === 1`, otherwise sets `'in_progress'` `[route.ts:POST]`.
- `subnet` increments `total_attempted`, resets `current_streak` to `0` on incorrect answers, and updates `best_streak` on `WHERE id = 1` `[route.ts:POST]`.
- Unrecognized `type` values in `POST` return HTTP `400` `[route.ts:POST]`.

## Side Effects
- Reads curriculum totals via `getPlatformTotals()` `[route.ts:GET]`.
- Reads and mutates SQLite tables `lesson_progress`, `lab_progress`, `exam_attempts`, and `subnet_stats` via `getDb()` `[route.ts:GET]`, `[route.ts:POST]`.

## Verification
- Run: `npm test`

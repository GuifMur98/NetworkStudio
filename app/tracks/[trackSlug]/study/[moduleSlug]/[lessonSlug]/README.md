# Track Study Lesson (`/tracks/[trackSlug]/study/[moduleSlug]/[lessonSlug]`)

## Overview
Dynamic server route rendering an individual lesson within a specialized track, complete with audio player, objectives, Markdown content with TOC outline, optional linked track GNS3 lab shortcut, interactive quiz, and module-level navigation.

## Interface
- `[page.tsx:dynamic]` — Route segment config set to `"force-dynamic"`.
- `[page.tsx:TrackLessonPage]` — Async server page component resolving `trackSlug`, `moduleSlug`, and `lessonSlug`, rendering `<AudioPlayer />`, `<MarkdownRenderer />`, `<LessonOutlineClient />`, optional `<QuizWidget />`, and track-scoped navigation.

## Invariants
- `[page.tsx:TrackLessonPage]` — Invokes `notFound()` when `getTrack(trackSlug)` or `getTrackLesson(trackSlug, moduleSlug, lessonSlug)` returns null/undefined.

## Side Effects
- `[page.tsx:TrackLessonPage]` — Reads track, lesson, and optional linked lab from `@/lib/content` (`getTrack`, `getTrackLesson`, `getTrackLab`) and extracts headings via `extractMarkdownHeadings`.

## Verification
- Run: `npm test`

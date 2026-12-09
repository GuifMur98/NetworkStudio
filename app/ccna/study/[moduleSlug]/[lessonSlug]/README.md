# CCNA Study Lesson (`/ccna/study/[moduleSlug]/[lessonSlug]`)

## Overview
Dynamic server page for rendering an individual CCNA guided study lesson with audio narration, learning objectives, Markdown content with table-of-contents outline, linked GNS3 lab shortcut, and interactive quiz.

## Interface
- `[page.tsx:dynamic]` — Route segment config set to `"force-dynamic"`.
- `[page.tsx:LessonPage]` — Async server page component resolving `moduleSlug` and `lessonSlug`, rendering `<AudioPlayer />`, `<MarkdownRenderer />`, `<LessonOutlineClient />`, optional `<QuizWidget />`, and previous/next lesson navigation.

## Invariants
- `[page.tsx:LessonPage]` — Invokes `notFound()` when `getLesson(moduleSlug, lessonSlug)` returns null/undefined.

## Side Effects
- `[page.tsx:LessonPage]` — Reads lesson, module list, and optional linked lab from `@/lib/content` (`getLesson`, `getAllModules`, `getLab`) and extracts headings via `extractMarkdownHeadings`.

## Verification
- Run: `npm test`

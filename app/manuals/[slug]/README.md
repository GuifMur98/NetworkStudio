# Manual Detail (`/manuals/[slug]`)

## Overview
Dynamic server page displaying an individual technical reference manual with category metadata, reading time, Markdown content, interactive table-of-contents sidebar, previous/next manual navigation, and related manuals.

## Interface
- `[page.tsx:dynamic]` — Route segment config set to `"force-dynamic"`.
- `[page.tsx:ManualDetailPage]` — Async server page component resolving `params.slug`, calling `notFound()` if absent, and rendering `<MarkdownRenderer />` and `<LessonOutlineClient />`.

## Invariants
- `[page.tsx:ManualDetailPage]` — Invokes `notFound()` when `getManual(slug)` returns null/undefined; selects up to 3 related manuals matching `manual.category` (falling back to any other 3 manuals).

## Side Effects
- `[page.tsx:ManualDetailPage]` — Reads manual content and catalog via `getManual` and `getAllManuals` from `@/lib/content` and parses headings with `extractMarkdownHeadings`.

## Verification
- Run: `npm test`

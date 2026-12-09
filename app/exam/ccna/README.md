# CCNA Exam Simulator (`/exam/ccna`)

## Overview
Certification exam simulator route combining the CCNA 200-301 bank and specialized track question banks into timed exam modes (`15`, `30`, `40`, `60`, `90` questions), domain-filtered flashcards, printable result reports, and attempt history.

## Interface
- `[page.tsx:metadata]` — Next.js static route metadata (`title`, `description`) for the certification exam simulator.
- `[page.tsx:dynamic]` — Route segment config set to `"force-dynamic"`.
- `[page.tsx:ExamPage]` — Server page component loading `getCCNAExam()` and `getTrackExams()` and passing them to `ExamSimulatorClient`.
- `[ExamSimulatorClient.tsx:ExamSimulatorClient]` — Client component (`"use client"`) implementing bank switching (`ccna`, `ccnp`, `fortigate`, `ccna-security`, `linux-rhcsa`, `kali-linux`), domain filtering, exam vs. flashcards mode, countdown timer, answer flagging, score calculation (`300 + (correct / total) * 700`), print view, and attempt history table.

## Invariants
- `[ExamSimulatorClient.tsx:selectQuestionsForMode]` — Distributes sampled questions evenly across sorted domains and shuffles both per-domain selections and the final array when `count < pool.length`.
- `[ExamSimulatorClient.tsx:handleSubmitExam]` — Computes scaled score as `Math.round(300 + (correctCount / Math.max(1, activeQuestions.length)) * 700)` and marks `passed` when `score >= exam.passingScore`.
- `[ExamSimulatorClient.tsx:handleSelectOption]` — Blocks answer changes once `submitted` is `true`.

## Side Effects
- `[page.tsx:ExamPage]` — Reads exam question banks from `@/lib/content` (`getCCNAExam`, `getTrackExams`).
- `[ExamSimulatorClient.tsx:loadHistory]` — Fetches `GET /api/progress` to populate recent exam attempts.
- `[ExamSimulatorClient.tsx:handleSubmitExam]` — Sends `POST /api/progress` (`type: "exam"`) with score, domain breakdown, and elapsed seconds, reloads history, and dispatches `"ns:progress-updated"` on `window`.
- `[ExamSimulatorClient.tsx:useEffect]` — Runs a 1-second `setInterval` countdown timer that auto-submits when `timeLeft <= 1`.
- `[ExamSimulatorClient.tsx:ExamSimulatorClient]` — Calls `window.print()` for printable score reports.

## Verification
- Run: `npm test`

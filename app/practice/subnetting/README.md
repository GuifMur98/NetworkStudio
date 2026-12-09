# Subnetting Practice (`/practice/subnetting`)

## Overview
Interactive infinite IPv4 subnetting trainer (`"use client"`) generating dynamic questions via `@/lib/subnet-utils`, scoring answers, displaying step-by-step explanations, and persisting streak/accuracy statistics.

## Interface
- `[page.tsx:SubnettingPracticePage]` — Default client page component generating questions with `generateSubnetQuestion` and computing subnet masks via `calculateSubnet`.

## Invariants
- `[page.tsx:handleAnswer]` — Ignores submissions when `submitted` is `true` or `quiz` is `null`; evaluates correctness strictly via `quiz.options[idx] === quiz.correctAnswer`.

## Side Effects
- `[page.tsx:useEffect]` — Initializes the first question and fetches `GET /api/progress` to hydrate `correct`, `incorrect`, `currentStreak`, and `bestStreak`.
- `[page.tsx:handleAnswer]` — Sends `POST /api/progress` (`type: "subnet"`, `{ isCorrect }`) to persist and refresh streak statistics.

## Verification
- Run: `npm test`

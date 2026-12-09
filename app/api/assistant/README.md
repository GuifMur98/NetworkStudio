# AI Assistant API (`/api/assistant`)

## Overview
Next.js dynamic API route providing the NetworkStudio technical tutor chat endpoint with conversation persistence in SQLite, multi-provider routing (Ollama -> Gemini -> local Cisco heuristic engine), and optional Server-Sent Events (SSE) streaming.

## Interface
- `dynamic = "force-dynamic"` `[route.ts:dynamic]` — forces dynamic execution for every chat and history request.
- `GET(req: Request)` `[route.ts:GET]` — fetches up to `200` persisted messages for `sessionId` (default `"main-assistant"`) from `ai_conversations` `[route.ts:GET]`.
- `DELETE(req: Request)` `[route.ts:DELETE]` — deletes all rows for `sessionId` (default `"main-assistant"`) from `ai_conversations` `[route.ts:DELETE]`.
- `POST(req: Request)` `[route.ts:POST]` — accepts `{ message | prompt, stream?, sessionId?, labContext?, conversationHistory? }`, routes across Ollama, Gemini, or local heuristic fallback, and returns either an SSE `text/event-stream` (`stream === true`) or JSON `{ reply, provider, model }` `[route.ts:POST]`.
- Internal helpers: `SYSTEM_PROMPT` `[route.ts:SYSTEM_PROMPT]`, `saveTurnToDb` `[route.ts:saveTurnToDb]`, `wrapSseAndPersist` `[route.ts:wrapSseAndPersist]`, `generateLocalResponse` `[route.ts:generateLocalResponse]`, `formatLabContext` `[route.ts:formatLabContext]`, `callOllama` `[route.ts:callOllama]`, `callGemini` `[route.ts:callGemini]`, `streamOllamaToSse` `[route.ts:streamOllamaToSse]`, `streamGeminiToSse` `[route.ts:streamGeminiToSse]`, `createLocalSseStream` `[route.ts:createLocalSseStream]`.
- Subdirectories:
  - `config`: [./config/README.md](./config/README.md) — manages AI provider/model settings and Ollama/Gemini endpoint discovery.

## Invariants
- `POST` requires a non-empty `message` or `prompt`, returning HTTP `400` otherwise `[route.ts:POST]`.
- Provider selection respects `readAiConfig().provider`: `"auto"` cascades `ollama` -> `gemini` (if `geminiApiKey` exists) -> `local-heuristic` (`"motor-heuristico-cisco"`), and `"local"` goes directly to `local-heuristic` `[route.ts:POST]`.
- Conversation turns are persisted to `ai_conversations` only when `sessionId` is provided and `assistantReply.trim()` is non-empty `[route.ts:saveTurnToDb]`, `[route.ts:wrapSseAndPersist]`.
- `GET` caps returned history rows at `LIMIT 200` ordered by `id ASC` `[route.ts:GET]`.

## Side Effects
- Reads and writes SQLite table `ai_conversations` via `getDb()` (`GET`, `DELETE`, `saveTurnToDb`) `[route.ts:GET]`, `[route.ts:DELETE]`, `[route.ts:saveTurnToDb]`.
- Reads AI configuration via `readAiConfig()` `[route.ts:POST]`.
- Performs outbound HTTP requests to Ollama (`${baseUrl}/api/tags`, `${baseUrl}/api/chat`, `2500`/`45000` ms timeouts) and Google Gemini (`generativelanguage.googleapis.com`, `30000` ms timeout) `[route.ts:callOllama]`, `[route.ts:callGemini]`, `[route.ts:streamOllamaToSse]`, `[route.ts:streamGeminiToSse]`.

## Verification
- Run: `npm test`

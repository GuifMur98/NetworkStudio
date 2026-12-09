# AI Assistant Config API (`/api/assistant/config`)

## Overview
Next.js dynamic API route that exposes sanitized AI provider configuration, probes Ollama and Gemini endpoints for model discovery, and persists AI settings into SQLite.

## Interface
- `dynamic = "force-dynamic"` `[route.ts:dynamic]` — disables caching so runtime DB config and probes remain fresh.
- `GET(req: Request)` `[route.ts:GET]` — reads AI settings via `readAiConfig()`, strips `geminiApiKey`, and optionally runs model discovery (`?discover=ollama|gemini|all|1` with optional `?ollamaUrl=...`) `[route.ts:GET]`.
- `POST(req: Request)` `[route.ts:POST]` — handles `action === "discover"` (probing Ollama/Gemini with optional overrides without saving) or persists `{ provider, ollamaBaseUrl, ollamaModel, geminiModel, geminiApiKey }` into SQLite `user_settings` and returns sanitized config `[route.ts:POST]`.
- Internal helper `runDiscovery(discoverMode, ollamaUrl, geminiKeyOverride)` `[route.ts:runDiscovery]` — runs `discoverOllama` and `discoverGemini` in parallel according to `discoverMode`.

## Invariants
- Never returns `geminiApiKey` in `GET` or `POST` JSON responses (explicitly destructured out before responding) `[route.ts:GET]`, `[route.ts:POST]`.
- `provider` is constrained to `"ollama"`, `"gemini"`, `"local"`, or `"auto"`, defaulting to `"auto"` `[route.ts:POST]`.
- Empty `geminiApiKey` strings in `POST` do not overwrite the previously stored API key (`geminiApiKey.trim().length > 0`) `[route.ts:POST]`.
- Trailing slashes on `ollamaBaseUrl` are stripped before discovery or storage (`replace(/\/+$/, "")`) `[route.ts:GET]`, `[route.ts:POST]`.

## Side Effects
- Reads AI configuration via `readAiConfig()` `[route.ts:GET]`, `[route.ts:POST]`.
- Performs outbound HTTP discovery requests to Ollama and Google Gemini APIs via `discoverOllama` and `discoverGemini` `[route.ts:runDiscovery]`.
- Upserts `ai_provider`, `ollama_base_url`, `ollama_model`, `gemini_model`, and `gemini_api_key` rows in SQLite `user_settings` via `getDb()` `[route.ts:POST]`.

## Verification
- Run: `npm test`

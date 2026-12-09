# AI Technical Tutor Route (`app/assistant`)

## Overview
Interactive AI network engineering tutor chat interface with SSE token streaming, quick-prompt suggestion chips, persistent conversation history, and an inline AI brain configurator supporting Ollama local discovery, Google Gemini API, and heuristic offline mode.

## Interface
- `AssistantPage()` (default export client component) — renders the chat workspace, suggestion chips, and collapsible AI brain configuration panel `[page.tsx:AssistantPage]`
- `FALLBACK_GEMINI_MODELS` — default Gemini model list used before API discovery succeeds `[page.tsx:FALLBACK_GEMINI_MODELS]`

## Invariants
- `handleSend` ignores blank messages and blocks concurrent sends while `loading` is `true`, attaching only the last 6 messages as `conversationHistory` `[page.tsx:handleSend]`.
- Conversation persistence is scoped to `sessionId: "main-assistant"` `[page.tsx:AssistantPage,page.tsx:handleSend]`.
- Handles both `text/event-stream` incremental SSE responses and standard JSON fallback replies `[page.tsx:handleSend]`.

## Side Effects
- Loads configuration and history on mount via `GET /api/assistant/config?discover=all` and `GET /api/assistant?sessionId=main-assistant` `[page.tsx:AssistantPage]`.
- Discovers models and persists provider settings via `POST /api/assistant/config` `[page.tsx:discoverModels,page.tsx:handleSaveBrain]`.
- Sends chat turns via `POST /api/assistant` and clears history via `DELETE /api/assistant?sessionId=main-assistant` `[page.tsx:handleSend,page.tsx:AssistantPage]`.
- Scrolls `messagesEndRef` smoothly whenever `messages` updates `[page.tsx:AssistantPage]`.

## Verification
- Run: `npm test`

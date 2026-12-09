# GNS3 Telnet Console API (`/api/gns3/console`)

## Overview
Next.js dynamic API route providing persistent, server-managed TCP Telnet sessions to GNS3 node console ports, supporting JSON polling, Server-Sent Events (SSE) live streaming, Telnet IAC negotiation, and interactive input/paste commands.

## Interface
- `dynamic = "force-dynamic"` `[route.ts:dynamic]` — disables static caching for stateful socket and SSE endpoints.
- `GET(req: Request)` `[route.ts:GET]` — requires query param `port`; connects or reuses a `TelnetSession` (waiting up to `1500` ms for readiness) and returns either a JSON snapshot (`{ key, host, port, connected, error, cursor, output, rawOutput }`) or an `text/event-stream` SSE stream (`stream=1`) emitting `snapshot`, `delta`, and `: keepalive` events `[route.ts:GET]`.
- `POST(req: Request)` `[route.ts:POST]` — validates integer `port` (`1–65535`) and executes `action`: `"disconnect"`, `"clear"`, `"wake"`, `"paste"` / `"paste_lines"`, or `"input"` (default) `[route.ts:POST]`.
- Internal session & Telnet protocol helpers: `getOrCreateSession` `[route.ts:getOrCreateSession]`, `waitForReady` `[route.ts:waitForReady]`, `processTelnetChunk` `[route.ts:processTelnetChunk]`, `appendOutput` `[route.ts:appendOutput]`, `getGns3Hostname` `[route.ts:getGns3Hostname]`.

## Invariants
- `port` in `POST` must be an integer between `1` and `65535` (HTTP `400` otherwise); `GET` requires a numeric non-zero `port` (HTTP `400` otherwise) `[route.ts:GET]`, `[route.ts:POST]`.
- `rawOutput` is ring-capped at `120000` chars (trimmed to last `90000`), and plain-text `output` is capped at `80000` chars (trimmed to last `60000`) `[route.ts:appendOutput]`.
- `paste` / `paste_lines` enforces a `500`-line maximum per request with a `50` ms delay between lines and returns HTTP `409` if the socket is disconnected or destroyed `[route.ts:POST]`.
- `input` returns HTTP `409` if the Telnet socket is not connected or is destroyed `[route.ts:POST]`.
- Background reaper closes and removes sessions idle for more than `15` minutes with zero active SSE listeners `[route.ts]`.

## Side Effects
- Maintains process-global state in `globalThis.__nsTelnetSessions` (`Map<string, TelnetSession>`) and `globalThis.__nsTelnetReaper` (`setInterval` every `60000` ms) `[route.ts]`.
- Opens and writes to raw TCP `net.Socket` connections to `${host}:${port}` (resolved via `getGns3HostMeta().hostname`) and negotiates Telnet IAC bytes (`251–254`, `250/240`) `[route.ts:getOrCreateSession]`, `[route.ts:processTelnetChunk]`.
- Streams SSE frames and `15000` ms heartbeat comments to HTTP clients `[route.ts:GET]`.

## Verification
- Run: `npm test`

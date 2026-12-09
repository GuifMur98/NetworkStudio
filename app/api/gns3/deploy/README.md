# GNS3 Lab & Sandbox Deploy API (`/api/gns3/deploy`)

## Overview
Next.js dynamic API route that inspects, deploys, starts, stops, resets, and injects initial CLI configurations into GNS3 projects for curriculum labs, built-in sandbox presets, and custom topologies.

## Interface
- `dynamic = "force-dynamic"` `[route.ts:dynamic]` — disables caching so live GNS3 project state is always queried.
- `GET(req: Request)` `[route.ts:GET]` — accepts `labSlug`, `sandboxPreset`, or `sandboxSlug`; checks GNS3 status, opens matching `networkstudio-${targetSlug}` project if closed, and returns `{ deployed, running, online, projectId, projectName, gns3Host, webProjectUrl, devices, links }` `[route.ts:GET]`.
- `POST(req: Request)` `[route.ts:POST]` — accepts `{ labSlug, sandboxPreset, sandboxSlug, customDevices, customLinks, action = "start" }` supporting actions `"start"` (create/repair/link/start and persist session), `"stop"`, `"apply_initial"`, and `"reset"` `[route.ts:POST]`.
- Internal helpers: `SANDBOX_PRESETS` `[route.ts:SANDBOX_PRESETS]`, `getHostMeta` `[route.ts:getHostMeta]`, `resolveTemplate` `[route.ts:resolveTemplate]`, `applyBaseLabConfigs` `[route.ts:applyBaseLabConfigs]`, `sendCliLines` `[route.ts:sendCliLines]`, `mapNodesOutput` `[route.ts:mapNodesOutput]`, `mapLinksOutput` `[route.ts:mapLinksOutput]`, `resolvePort` `[route.ts:resolvePort]`, `resolveLogicalPortIndex` `[route.ts:resolveLogicalPortIndex]`, `parseIpAndMask` `[route.ts:parseIpAndMask]`, `stripTelnetIac` `[route.ts:stripTelnetIac]`.

## Invariants
- Project names are deterministically prefixed as `networkstudio-${targetSlug}` (`sandbox-${...}` for presets/custom topologies) `[route.ts:GET]`, `[route.ts:POST]`.
- `GET` returns HTTP `400` when `labSlug`, `sandboxPreset`, and `sandboxSlug` are all missing `[route.ts:GET]`.
- `POST` returns HTTP `404` if `getLab(labSlug)` is not found, HTTP `400` if no topology source (`customDevices`, `sandboxPreset`, `labSlug`) is provided, HTTP `503` if GNS3 server status is offline, and HTTP `500` on uncaught exceptions `[route.ts:POST]`.
- `apply_initial` requires a valid curriculum `labSlug` (`activeLab`) and an existing GNS3 project (HTTP `400` otherwise); `applyBaseLabConfigs` injects IP configs for VPCS, IOS routers/switches, FortiGate, ASAv, and Linux/Noble/Ubuntu/Kali nodes `[route.ts:POST]`, `[route.ts:applyBaseLabConfigs]`.
- During `"start"` / `"reset"`, QEMU templates and nodes with `hda_disk_interface === "none"` are auto-repaired to `"virtio"` (with `console_type: "telnet"` on templates, stopping running nodes first if needed), and duplicate exact links are skipped `[route.ts:POST]`.
- `sendCliLines` enforces a `16000` ms socket timeout per device when injecting CLI lines `[route.ts:sendCliLines]`.

## Side Effects
- Calls GNS3 REST APIs via `getGNS3Client()` (`checkStatus`, `getProjects`, `openProject`, `createProject`, `deleteProject`, `startProject`, `stopProject`, `getTemplates`, `updateTemplate`, `getProjectNodes`, `createNode`, `updateNode`, `stopNode`, `getProjectLinks`, `createLink`) `[route.ts:GET]`, `[route.ts:POST]`.
- Upserts and updates rows in SQLite table `gns3_sessions` via `getDb()` on `"start"` and `"stop"` `[route.ts:POST]`.
- Opens raw TCP Telnet connections (`net.Socket`) to started device console ports during `apply_initial` `[route.ts:applyBaseLabConfigs]`, `[route.ts:sendCliLines]`.

## Verification
- Run: `npm test`

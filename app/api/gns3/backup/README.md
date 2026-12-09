# GNS3 CLI Backup API (`/api/gns3/backup`)

## Overview
Next.js dynamic API route that captures running CLI configurations over Telnet from all started nodes in a GNS3 project and formats them into a consolidated text backup bundle.

## Interface
- `dynamic = "force-dynamic"` `[route.ts:dynamic]` — forces dynamic server rendering on every request.
- `POST(req: Request)` `[route.ts:POST]` — accepts JSON `{ projectId }`, queries project nodes and metadata from GNS3, executes vendor-specific backup commands via `runDeviceCommandsTelnet` on started Telnet nodes, and returns `{ ok, projectName, deviceCount, bundle, devices }`.
- Internal helper `getBackupCommands(templateHint: string)` `[route.ts:getBackupCommands]` — selects CLI backup commands (`show ip` for VPCS, `ip -brief addr` / `ip route` for Linux/Ubuntu/Noble/Kali, `show full-configuration | grep -f .` for FortiGate, or `show running-config` by default).

## Invariants
- Requires a non-empty `projectId` in the request body; returns HTTP `400` otherwise `[route.ts:POST]`.
- Only targets nodes where `status === "started"`, `typeof n.console === "number"`, and `!n.console_type || n.console_type === "telnet"` `[route.ts:POST]`.
- Falls back to `"[Sin salida CLI en consola]"` when a device produces empty Telnet output `[route.ts:POST]`.

## Side Effects
- Performs HTTP calls to the configured GNS3 server via `getGNS3Client()` (`getProjects()`, `getProjectNodes(projectId)`) `[route.ts:POST]`.
- Reads runtime GNS3 hostname via `getGns3HostMeta()` `[route.ts:POST]`.
- Opens TCP Telnet connections to each eligible node's console port on `hostname` with a `1400` ms command wait via `runDeviceCommandsTelnet` `[route.ts:POST]`.

## Verification
- Run: `npm test`

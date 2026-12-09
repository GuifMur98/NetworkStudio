# CCNA Lab Studio (`/ccna/labs/[labSlug]`)

## Overview
Dynamic route and interactive client workbench for launching, inspecting, configuring, and evaluating individual CCNA GNS3 laboratories. Also exports `LabClientStudio`, which is reused by `/tracks/[trackSlug]/labs/[labSlug]`.

## Interface
- `[page.tsx:dynamic]` — Route segment config set to `"force-dynamic"`.
- `[page.tsx:LabStudioPage]` — Async server page component resolving `params.labSlug`, calling `notFound()` if missing, computing `prevLab`/`nextLab`, and rendering `LabClientStudio`.
- `[LabClientStudio.tsx:LabClientStudio]` — Client component (`"use client"`) providing GNS3 lab deployment (`start`, `stop`, `reset`, `apply_initial`), per-node power actions (`start`, `stop`, `reload`), pre-flight template/RAM estimation, interactive `TopologyViewer`, `ConsoleTerminalModal`, `PacketCapturePanel`, `LabTutorDrawer`, task checklist, automated CLI/manual-config evaluator, and official solution viewer.

## Invariants
- `[page.tsx:LabStudioPage]` — Invokes `notFound()` when `getLab(labSlug)` returns null/undefined.
- `[LabClientStudio.tsx:handleOpenConsole]` — Automatically triggers `handleDeploy("start")` if the target node is not `"started"` and blocks opening if `consolePort` is absent.
- `[LabClientStudio.tsx:handleToggleTask]` — Persists task checkbox state as a `{ [index]: boolean }` object map keyed by task index.

## Side Effects
- `[page.tsx:LabStudioPage]` — Reads lab metadata and ordering via `getLab` and `getAllLabs`.
- `[LabClientStudio.tsx:useEffect]` — On mount/lab change, queries `GET /api/gns3/deploy?labSlug=...`, `GET /api/progress`, and `GET /api/gns3/catalog`.
- `[LabClientStudio.tsx:handleDeploy]` — Sends `POST /api/gns3/deploy` (`start`, `stop`, `reset`).
- `[LabClientStudio.tsx:handleApplyInitial]` — Sends `POST /api/gns3/deploy` (`action: "apply_initial"`) to inject base interface IPs over Telnet.
- `[LabClientStudio.tsx:handleNodeAction]` — Sends `POST /api/gns3/node` (`start`, `stop`, `reload`).
- `[LabClientStudio.tsx:handleStartCapture]` / `[LabClientStudio.tsx:handleStopCapture]` — Sends `POST /api/gns3/capture` to manage link packet captures.
- `[LabClientStudio.tsx:handleToggleTask]` — Sends `POST /api/progress` (`type: "lab_tasks"`).
- `[LabClientStudio.tsx:handleEvaluate]` — Sends `POST /api/gns3/evaluate`, dispatches `window` custom event `"ns:progress-updated"`, and alerts on evaluation error.
- `[LabClientStudio.tsx:copyTelnet]` — Writes `telnet <host> <port>` to `navigator.clipboard`.

## Verification
- Run: `npm test`

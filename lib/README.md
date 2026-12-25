# lib

## Overview
Core shared library package for NetworkStudio providing SQLite persistence, runtime configuration, filesystem-backed curriculum/lab content loading, GNS3 REST v2 & Telnet automation, template/catalog evaluation, PCAP decoding, IPv4/IPv6/VLSM networking calculators, AI provider discovery, Markdown TOC extraction, and browser client utilities.

## Interface

### Persistence & Runtime Settings
- `[db.ts:getDataDir]` - Returns the resolved `data` directory path under `NETWORKSTUDIO_DATA_DIR` or `process.cwd()`.
- `[db.ts:getDbPath]` - Returns the resolved SQLite database file path (`DATABASE_PATH` override or `<dataDir>/networkstudio.db`).
- `[db.ts:getDb]` / `[db.ts:default]` - Returns the initialized singleton `better-sqlite3` database handle stored on `globalThis.__networkstudio_db` (with `__networkstudio_db_path` auto-switching and `process.once("exit")` cleanup).
- `[api-validation.ts:parseJsonBody]` / `[api-validation.ts:isValidGns3Id]` / `[api-validation.ts:sanitizeUploadFilename]` / `[api-validation.ts:isFiniteNonNegInt]` - Shared API input validation helpers (`400` malformed JSON rejection, safe single-segment GNS3 IDs, emulator image extension allowlist, and bounded non-negative integers).
- `[security.ts:isSafeSlug]` / `[security.ts:isValidGithubRepo]` / `[security.ts:stripEnvNewlines]` / `[security.ts:sanitizeSvgColor]` / `[security.ts:isSafeHttpUrl]` / `[security.ts:isSameOriginUrl]` / `[security.ts:isAllowedOvaTargetDir]` - Shared security validators for slugs, GitHub `owner/repo` strings, `.env.local` newline stripping, SVG colors, HTTP(S) SSRF checks (blocking IPv4/IPv6-mapped metadata, `0.0.0.0`, `[::]`, and `fe80::` link-local while allowing LAN/loopback), origin comparison, and OVA destination directories.
- `[settings.ts:DEFAULT_OVA_DOWNLOAD_URL]` - Default OVA image download URL constant.
- `[settings.ts:normalizeHostUrl]` - Normalizes host strings by trimming trailing slashes and defaulting to `http://` when no scheme is present.
- `[settings.ts:RuntimeConfig]` / `[settings.ts:PublicRuntimeConfig]` / `[settings.ts:UpdateRuntimeConfigInput]` - Full, secret-masked public, and update payload runtime configuration interfaces.
- `[settings.ts:getRuntimeConfig]` - Reads resolved runtime configuration (SQLite -> environment -> defaults).
- `[settings.ts:getPublicRuntimeConfig]` - Returns secret-masked configuration with source provenance (`sqlite` | `env` | `default`), `needsSetup`, `dbPath`, and `isPackaged`.
- `[settings.ts:getGns3HostMeta]` - Parses `gns3Host` into `{ baseUrl, hostname, user, pass }`.
- `[settings.ts:saveRuntimeConfig]` - Persists configuration updates to SQLite and optionally writes `.env.local`.
- `[settings.ts:resetSettingsToEnvDefaults]` - Deletes configurable setting keys from SQLite `user_settings`.

### AI Provider Discovery
- `[ai-config.ts:DEFAULT_GEMINI_MODELS]` - Fallback list of Gemini model IDs.
- `[ai-config.ts:AiConfig]` - AI provider configuration interface.
- `[ai-config.ts:readAiConfig]` - Reads AI provider settings from `[settings.ts:getRuntimeConfig]`.
- `[ai-config.ts:discoverOllama]` - Queries an Ollama instance's `/api/tags` endpoint for online status and model names.
- `[ai-config.ts:discoverGemini]` - Queries Google's `generativelanguage.googleapis.com/v1beta/models` endpoint for `generateContent`-capable Gemini models with fallback to `DEFAULT_GEMINI_MODELS`.

### Curriculum, Labs, Tracks, Manuals & Exams Content
- `[content.ts:QuizQuestion]`, `[content.ts:LessonMeta]`, `[content.ts:Lesson]`, `[content.ts:LessonSummary]`, `[content.ts:Module]` - Lesson and CCNA module types.
- `[content.ts:LabDevice]`, `[content.ts:LabLink]`, `[content.ts:LabAddressing]`, `[content.ts:LabCheck]`, `[content.ts:Lab]` - Lab topology, addressing, verification check, and guide/solution types.
- `[content.ts:TrackModule]`, `[content.ts:Track]`, `[content.ts:Manual]` - Track and technical manual types.
- `[content.ts:invalidateContentCache]` - Clears the `globalThis` content cache bucket.
- `[content.ts:getContentDir]` - Resolves the root content directory (`NETWORKSTUDIO_CONTENT_DIR` or `./content`).
- `[content.ts:getCourseInfo]` - Reads `ccna/course.json`.
- `[content.ts:getAllModules]` / `[content.ts:getLesson]` - Loads CCNA modules and individual Markdown lessons with `gray-matter` frontmatter.
- `[content.ts:getAllLabs]` / `[content.ts:getLab]` - Loads CCNA labs (with optional `includeDocs` flag) and searches CCNA or track lab directories by slug.
- `[content.ts:getAllTracks]` / `[content.ts:getTrack]` / `[content.ts:getTrackLab]` / `[content.ts:getTrackLesson]` - Loads learning tracks (with optional `includeDocs` flag) and track-scoped labs/lessons.
- `[content.ts:getAllManuals]` / `[content.ts:getManual]` - Loads Markdown manuals from `content/manuals`.
- `[content.ts:getPlatformTotals]` - Aggregates total lesson, lab, and manual counts across CCNA and tracks.
- `[content.ts:getCCNAExam]` / `[content.ts:getTrackExams]` - Loads practice exam JSON files under `content/exams`.

### GNS3 Client, Templates, Catalog & Telnet
- `[gns3-client.ts:GNS3Template]`, `[gns3-client.ts:GNS3Drawing]`, `[gns3-client.ts:GNS3Port]`, `[gns3-client.ts:GNS3Node]`, `[gns3-client.ts:GNS3Project]` - GNS3 REST v2 entity interfaces.
- `[gns3-client.ts:GNS3Client]` - REST v2 client class covering status, templates, projects (create/open/close/duplicate/import/export/delete/snapshots), nodes (CRUD/start/stop/reload/suspend/duplicate), links (CRUD/filters/captures/PCAP streaming), computes/images, symbols, and SVG drawings.
- `[gns3-client.ts:getGNS3Client]` / `[gns3-client.ts:resetGNS3ClientCache]` - Returns or invalidates the cached `GNS3Client` instance keyed by current runtime credentials.
- `[gns3-catalog.ts:CatalogTemplateItem]`, `[gns3-catalog.ts:UnregisteredImageItem]`, `[gns3-catalog.ts:MappedNodePort]` - Catalog and port-mapping interfaces.
- `[gns3-catalog.ts:isHelperDiskFilename]` - Identifies helper/BIOS disk filenames (`empty*`, `ovmf*`, `config.img`, `virtioa.qcow2`, `*.fd`).
- `[gns3-catalog.ts:inferImagePreset]` - Infers template metadata (name, category, RAM, adapters, console type, symbol) from an image filename and emulator type.
- `[gns3-catalog.ts:evaluateTemplatesCatalog]` - Evaluates template availability against server images and lists unregistered emulator images.
- `[gns3-catalog.ts:resolveNodePortLabel]` / `[gns3-catalog.ts:mapNodePortsWithLinks]` / `[gns3-catalog.ts:hasLinkPortConflict]` - Resolves port labels, maps node ports to active links, and validates new link endpoints against conflicts.
- `[gns3-templates.ts:TargetTemplateSpec]`, `[gns3-templates.ts:TemplateProvisionResult]` - Template provisioning interfaces.
- `[gns3-templates.ts:REQUIRED_QEMU_TEMPLATES]` - Required QEMU template definitions (`vios-l3`, `vios-l2`, `asav`, `fortigate`, `noble-linux`).
- `[gns3-templates.ts:provisionAndVerifyGns3Templates]` - Verifies and optionally creates or repairs `REQUIRED_QEMU_TEMPLATES` on a GNS3 server.
- `[gns3-telnet.ts:stripTelnetIac]` - Strips Telnet IAC (`0xff`) negotiation bytes from raw TCP socket streams.
- `[gns3-telnet.ts:sendTelnetCliLines]` - Pushes CLI configuration line sequences over a raw TCP Telnet socket with setup-dialog and enable-password handling.
- `[gns3-telnet.ts:cleanTerminalText]` - Strips ANSI CSI/OSC escape sequences and carriage returns.
- `[gns3-telnet.ts:runDeviceCommandsTelnet]` - Executes CLI command batches over a raw TCP Telnet socket with IAC negotiation, paging handling, and Cisco/FortiOS initialization.
- `[gns3-telnet.ts:getBackupCommandForTemplate]` - Returns the running-config/interface backup command for a node template or type.

### Packet Parsing, Subnetting & Markdown
- `[pcap-parser.ts:DecodedPacket]` - Decoded packet summary interface.
- `[pcap-parser.ts:parsePcapBuffer]` - Parses little-endian and big-endian libpcap `Buffer` streams into decoded Ethernet/802.1Q/ARP/IPv4/IPv6/L2-LLC packet records.
- `[subnet-utils.ts:SubnetResult]`, `[subnet-utils.ts:VLSMSubnetReq]`, `[subnet-utils.ts:VLSMSubnetAllocated]`, `[subnet-utils.ts:SubnetQuestion]`, `[subnet-utils.ts:SubnetQuiz]`, `[subnet-utils.ts:SubnetTableRow]` - IPv4/VLSM/quiz interfaces and types.
- `[subnet-utils.ts:SUBNET_TABLE]` - Precomputed CIDR `/8`–`/32` reference table.
- `[subnet-utils.ts:ipToLong]`, `[subnet-utils.ts:longToIp]`, `[subnet-utils.ts:cidrToMask]`, `[subnet-utils.ts:maskToCidr]`, `[subnet-utils.ts:getWildcard]`, `[subnet-utils.ts:cidrToWildcard]`, `[subnet-utils.ts:calculateWildcard]`, `[subnet-utils.ts:toBinaryString]` - IPv4 address, mask, wildcard, and binary conversion helpers.
- `[subnet-utils.ts:calculateSubnet]`, `[subnet-utils.ts:calculateVLSM]`, `[subnet-utils.ts:summarizeRoutes]` - Subnet calculation, VLSM allocation, and route summarization functions.
- `[subnet-utils.ts:formatIPv6]`, `[subnet-utils.ts:macToEUI64]`, `[subnet-utils.ts:macToEui64]` - IPv6 classification, expansion, RFC 5952 zero-compression, and EUI-64 interface ID derivation.
- `[subnet-utils.ts:generateSubnetQuestion]` / `[subnet-utils.ts:generateSubnetQuiz]` - Generates randomized CCNA subnetting quiz questions.
- `[markdown-toc.ts:slugifyHeading]` / `[markdown-toc.ts:extractMarkdownHeadings]` - Generates anchor slugs and extracts `##`/`###` headings outside fenced code blocks.

### Desktop Bridge & Client Browser Utilities
- `[desktop-bridge.ts:OvaProgressPayload]` / `[desktop-bridge.ts:NetworkStudioDesktopBridge]` - TypeScript contract for the desktop preload bridge (`window.networkstudioDesktop`).
- `[external-console.ts:ExternalConsoleLaunchParams]` - External console launch parameter interface.
- `[external-console.ts:getSavedExternalConsoleTemplate]` / `[external-console.ts:saveExternalConsoleTemplate]` - Reads/saves custom external console URI templates in `localStorage`.
- `[external-console.ts:buildExternalConsoleUri]` / `[external-console.ts:launchExternalConsole]` - Builds console URIs (`telnet`, `vnc`, `spice`, `http`, `https`, or custom template) and launches via desktop bridge or fallback anchor click.
- `[sse-client.ts:SseStreamMeta]` / `[sse-client.ts:consumeAiTutorResponse]` - Shared client helper parsing `text/event-stream` SSE deltas or JSON fallback payloads for AI tutor chats.
- `[toast.ts:ToastTone]` / `[toast.ts:ToastDetail]` / `[toast.ts:notifyToast]` - Client-side toast notification event dispatcher.

## Invariants
- `[db.ts:getDb]` initializes SQLite with `journal_mode = WAL`, `synchronous = NORMAL`, `busy_timeout = 5000`, and `foreign_keys = ON`, executes DDL and `lab_progress` migrations inside a transaction (`db.transaction(...)`), seeds `subnet_stats` row `id = 1`, and automatically closes the prior handle if `DATABASE_PATH` changes before returning the `globalThis.__networkstudio_db` singleton.
- `[settings.ts:getRuntimeConfig]` resolves settings with precedence SQLite `user_settings` > `process.env` > built-in defaults and normalizes `gns3Host` to an HTTP/HTTPS URL; `[settings.ts:getPublicRuntimeConfig]` never exposes raw `gns3Pass` or `geminiApiKey` values, returning boolean presence flags instead.
- `[settings.ts:saveRuntimeConfig]` only writes `.env.local` when `syncEnvFile` is true and `process.env.NETWORKSTUDIO_PACKAGED !== "1"`.
- `[content.ts:getCacheBucket]` caches loaded content in `globalThis.__networkstudio_content_cache__`, invalidating on `contentDir` changes or after `DEV_CACHE_TTL_MS` (3000ms) outside production; `[content.ts:getLab]` resolves CCNA labs before scanning track labs.
- `[ai-config.ts:discoverGemini]` always returns `DEFAULT_GEMINI_MODELS` when the API key is absent, the API fails, or no `generateContent`-capable Gemini models are discovered.
- `[gns3-client.ts:getGNS3Client]` invalidates and recreates the cached `GNS3Client` whenever `gns3Host`, `gns3User`, or `gns3Pass` changes; all REST path IDs (`projectId`, `nodeId`, `linkId`, `drawingId`, `snapshotId`, `templateId`, `computeId`) are URI-encoded via `encodeURIComponent`; `[gns3-client.ts:createProject]` reuses and opens an existing project with the same name instead of creating a duplicate.
- `[gns3-client.ts:downloadLinkPcap]` bounds streamed PCAP reads by `maxWaitMs` (default 1500ms), `maxBytes` (default 2 MiB), and a 300ms idle snap-finish once >= 24 bytes are received, returning an empty `Buffer` if `fetch()` aborts and accumulated bytes if stream reading aborts.
- `[gns3-catalog.ts:hasLinkPortConflict]` forbids self-links (`nodeAId === nodeBId`) and duplicate `(node_id, adapter_number, port_number)` connections; `[gns3-templates.ts:provisionAndVerifyGns3Templates]` mutates GNS3 templates only when `applyRepairs` is `true` and GNS3 is online.
- `[gns3-telnet.ts:runDeviceCommandsTelnet]` enforces an 18000ms overall socket timeout (recognizing IOS/ASA/FTD/CSR/C8000v/Nexus, Viptela `vEdge`/`vBond`/`vSmart`, FortiGate, and Linux `login:` prompts), settles immediately on early TCP `"close"` events, unrefs its reaper interval (`__nsTelnetReaper.unref()`), and destroys the TCP socket on completion, error, or timeout.
- `[pcap-parser.ts:parsePcapBuffer]` requires at least a 24-byte header with valid LE/BE PCAP magic (`0xa1b2c3d4` or `0xa1b23c4d`) and stops at truncated/zero-length records or `maxPackets` (default 200).
- `[subnet-utils.ts:calculateSubnet]` preserves RFC 3021 `/31` (2 usable hosts) and `/32` (1 usable host) semantics; `[subnet-utils.ts:calculateVLSM]` allocates subnets in descending `hostsNeeded` order with a minimum `/30` block for 1–2 host requests; `[subnet-utils.ts:macToEUI64]` requires exactly 12 hex digits.
- `[markdown-toc.ts:extractMarkdownHeadings]` ignores headings inside triple-backtick code fences and emits only `h2`/`h3` entries with non-empty slugs.
- `[external-console.ts:getSavedExternalConsoleTemplate]`, `[external-console.ts:saveExternalConsoleTemplate]`, `[external-console.ts:launchExternalConsole]`, and `[toast.ts:notifyToast]` guard against server-side execution (`typeof window === "undefined"`).

## Side Effects
- `[db.ts:DATA_DIR]` creates the SQLite data directory on disk (`fs.mkdirSync(..., { recursive: true })`) at module load; `[db.ts:getDb]` opens/creates `networkstudio.db` and executes DDL/seed SQL.
- `[settings.ts:saveRuntimeConfig]` and `[settings.ts:resetSettingsToEnvDefaults]` mutate SQLite `user_settings`; `[settings.ts:saveRuntimeConfig]` may write `.env.local` via `fs.writeFileSync`.
- `[content.ts:getCourseInfo]`, `[content.ts:getAllModules]`, `[content.ts:getLesson]`, `[content.ts:getAllLabs]`, `[content.ts:getLab]`, `[content.ts:getAllTracks]`, `[content.ts:getTrack]`, `[content.ts:getTrackLab]`, `[content.ts:getTrackLesson]`, `[content.ts:getAllManuals]`, `[content.ts:getManual]`, `[content.ts:getCCNAExam]`, `[content.ts:getTrackExams]` read files/directories synchronously from disk; `[content.ts:getCacheBucket]` and `[content.ts:invalidateContentCache]` mutate `globalThis`.
- `[ai-config.ts:discoverOllama]` and `[ai-config.ts:discoverGemini]` make outbound HTTP `fetch` requests (`cache: "no-store"`) to Ollama and Google Generative Language API.
- `[gns3-client.ts:GNS3Client]` and `[gns3-templates.ts:provisionAndVerifyGns3Templates]` make outbound HTTP `fetch` requests against the GNS3 REST v2 server, mutating remote projects, templates, nodes, links, captures, snapshots, drawings, and images; `[gns3-client.ts:getGNS3Client]` / `[gns3-client.ts:resetGNS3ClientCache]` mutate module-level singleton state.
- `[gns3-telnet.ts:runDeviceCommandsTelnet]` opens raw TCP sockets to GNS3 node Telnet consoles and sends Telnet IAC negotiations, credentials, and CLI commands.
- `[external-console.ts:getSavedExternalConsoleTemplate]` / `[external-console.ts:saveExternalConsoleTemplate]` read/write `window.localStorage` (`ns_external_console_cmd`); `[external-console.ts:launchExternalConsole]` invokes `window.networkstudioDesktop.launchExternalConsole` IPC or appends/clicks/removes a temporary `<a>` element on `document.body`.
- `[toast.ts:notifyToast]` dispatches a `"ns:toast"` `CustomEvent` on `window`.

## Verification
- Run: `npm test`

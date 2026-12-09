# Components

## Overview
Client and shared UI component library for NetworkStudio. Covers the persistent NOC application shell (`AppShell`, `CommandPalette`, `ToastContainer`), curriculum study tools (`MarkdownRenderer`, `LessonOutlineClient`, `AudioPlayer`, `QuizWidget`), AI tutoring and infrastructure diagnostics (`LabTutorDrawer`, `InfraHealthCard`), and the GNS3 topology/console/packet-capture workspace (`Gns3StudioCanvas`, `TopologyViewer`, `NetworkNodeGlyph`, `ConsoleTerminalModal`, `NodeConfigureModal`, `LinkFiltersModal`, `PacketCapturePanel`), plus the subnetting calculator suite in `./Calculators/README.md`.

## Interface
- `./Calculators/README.md` (`[Calculators/NetworkCalculators.tsx:NetworkCalculators]`): 8-tab IPv4/IPv6 subnetting, VLSM, CIDR, wildcard, route summarization, EUI-64, binary, and reference table suite.
- `[AppShell.tsx:AppShell]`: Persistent desktop sidebar / mobile drawer shell with top context bar, `Ctrl+K`/`Cmd+K` search trigger, GNS3 health polling, global progress meter, `/setup` banner, `CommandPalette`, and `ToastContainer`.
- `[AudioPlayer.tsx:AudioPlayer]`: Web Speech API (`speechSynthesis`) text-to-speech narrator with markdown stripping and `1.0x`/`1.25x`/`1.5x` speed cycling.
- `[CommandPalette.tsx:CommandPalette]`: `Ctrl+K` modal search palette across lessons, labs, manuals, and tools fetched from `/api/search`.
- `[ConsoleTerminalModal.tsx:ConsoleTerminalModal]`, `[ConsoleTerminalModal.tsx:ConsoleTarget]`: Multi-device VT100 (`@xterm/xterm`) and embedded Web/VNC console modal with SSE Telnet streaming, bulk line paste, `.log` export, minimize dock, and external console launch.
- `[Gns3StudioCanvas.tsx:Gns3StudioCanvas]`, `[Gns3StudioCanvas.tsx:StudioNode]`, `[Gns3StudioCanvas.tsx:StudioLink]`, `[Gns3StudioCanvas.tsx:StudioLinkFilters]`, `[Gns3StudioCanvas.tsx:StudioDrawing]`, `[Gns3StudioCanvas.tsx:CanvasToolMode]`, `[Gns3StudioCanvas.tsx:SingleNodeAction]`, `[Gns3StudioCanvas.tsx:BatchNodeAction]`, `[Gns3StudioCanvas.tsx:StudioLinkAction]`: Interactive SVG sandbox canvas supporting drag-and-drop template placement, multi-node marquee selection, grid snapping, port-level cable wiring, annotations (`note`/`rect`/`ellipse`/`line`), and node/link/drawing context menus.
- `[InfraHealthCard.tsx:InfraHealthCard]`: Dual status card reporting GNS3 server/templates health and Ollama/Gemini AI configuration.
- `[LabTutorDrawer.tsx:LabTutorDrawer]`: Slide-over contextual AI tutor drawer streaming responses from `/api/assistant` with lab tasks, addressing, and evaluation context.
- `[LessonOutlineClient.tsx:LessonOutlineClient]`, `[LessonOutlineClient.tsx:TocHeading]`: Fixed top reading-progress bar and desktop sticky table-of-contents synced to scroll position.
- `[LinkFiltersModal.tsx:LinkFiltersModal]`: Modal editor for GNS3 link suspension (`suspend`) and packet filters (`delay`, `packet_loss`, `frequency_drop`, `corrupt`, `bpf`).
- `[MarkdownRenderer.tsx:MarkdownRenderer]`: `react-markdown` renderer with `remarkGfm`, optional `rehypeHighlight`, heading slug IDs via `slugifyHeading`, and copyable code blocks (`CodeBlockFrame`).
- `[NetworkNodeGlyph.tsx:NetworkNodeGlyph]`, `[NetworkNodeGlyph.tsx:classifyDeviceKind]`, `[NetworkNodeGlyph.tsx:NodeGlyphKind]`: Device classification helper and standardized SVG network symbol glyphs (`router`, `switch`, `firewall`, `host`, `cloud`).
- `[NodeConfigureModal.tsx:NodeConfigureModal]`: Tabbed GNS3 node configuration modal (`general`, `network`, `hardware`) for QEMU hardware/adapters, Ethernet switch VLAN/dot1q/QinQ ports, hub ports, Cloud UDP tunnels, and node metadata.
- `[PacketCapturePanel.tsx:PacketCapturePanel]`, `[PacketCapturePanel.tsx:CaptureTarget]`: Live PCAP frame inspector table with protocol/address/info filtering, stop control, and `.pcap` download.
- `[QuizWidget.tsx:QuizWidget]`: Per-lesson multiple-choice comprehension quiz with score grading, saved best-record lookup, and progress persistence.
- `[ToastContainer.tsx:ToastContainer]`: Floating bottom-right toast stack listening to `"ns:toast"` window events.
- `[TopologyViewer.tsx:TopologyViewer]`, `[TopologyViewer.tsx:ActiveDeviceInfo]`, `[TopologyViewer.tsx:ActiveLinkInfo]`: Read-only lab topology SVG viewer with zoom/pan, live node/link status, node/link context menus, and collapsible IP addressing table.

## Invariants
- `[AppShell.tsx:AppShell]`: Initializes `stats.total` to `totalLessons + totalLabs`, hides the footer on `/sandbox` and `/assistant`, closes the mobile drawer on `pathname` changes, and renders the `/setup` banner only when `needsSetup` is truthy outside `/setup` and `/settings`.
- `[AudioPlayer.tsx:AudioPlayer]`: Strips markdown fences, inline code, headings, and formatting punctuation before synthesis, prefers `"es"` voices when present, and cycles `rate` strictly across `1.0 -> 1.25 -> 1.5 -> 1.0`.
- `[CommandPalette.tsx:CommandPalette]`: Renders `null` when `!open`, caps unfiltered items at `14` and multi-term filtered items at `20`, and clamps keyboard highlight indices to `[0, filtered.length - 1]`.
- `[ConsoleTerminalModal.tsx:ConsoleTerminalModal]`: Keeps the modal mounted (visually hidden) when `minimized` is `true` to preserve the SSE stream and terminal buffer, initializes `@xterm/xterm` when `viewMode !== "webvnc"` (re-evaluating on `[target, viewMode]`, defaulting to `"webvnc"` for `vnc`/`http`/`https`), embeds only `https?://` `webConsoleUrl` iframes with `sandbox`, guards `fitAddon.fit()` on `clientHeight > 40`, and handles `Escape` close only when `!showPasteBox && !minimized`.
- `[Gns3StudioCanvas.tsx:Gns3StudioCanvas]`: Snaps coordinates to `20`px increments when `snapToGrid` is `true`, throttles `pointermove` updates via `requestAnimationFrame`, clamps `zoom` to `[0.35, 2.6]`, blocks dragging on `locked` nodes/drawings, prevents connecting busy ports (`linkId` set) or connecting a node to itself, suppresses `Ctrl+A`/`Delete`/`Backspace` shortcuts inside editable controls, and renders drawings/nodes sorted ascending by `z`.
- `[InfraHealthCard.tsx:InfraHealthCard]`: Always resets `loading` to `false` in `finally` after concurrent `/api/gns3/status` and `/api/assistant/config?discover=ollama` fetches.
- `[LabTutorDrawer.tsx:LabTutorDrawer]`: Blocks empty or concurrent sends (`!q || loading`), bounds `conversationHistory` to the last `6` messages, handles both `text/event-stream` SSE deltas and fallback JSON payloads, renders with `role="dialog"` / `aria-modal="true"` + `.ns-drawer-right` slide transition, and closes on backdrop click or `Escape`.
- `[LessonOutlineClient.tsx:LessonOutlineClient]`: Clamps `scrollPct` to `[0, 100]` using `Math.max(1, doc.scrollHeight - window.innerHeight)` and highlights the last heading whose `getBoundingClientRect().top <= 130`.
- `[LinkFiltersModal.tsx:LinkFiltersModal]`: Clamps `packet_loss` and `corrupt` to `[0, 100]`, clamps `delay`/`jitter` to `>= 0`, and emits `[]` for inactive filter arrays.
- `[MarkdownRenderer.tsx:MarkdownRenderer]`: Generates `h2`/`h3` element `id` attributes via `slugifyHeading` so TOC anchors align with `LessonOutlineClient`, applies `rehypeHighlight` only when `highlight` is `true`, renders blur-masked copy crossfade on `CodeBlockFrame`, and wraps SVG diagrams (`IllustrationFigure`) with an accessible `Escape`-closable `.ns-modal-surface` lightbox.
- `[NetworkNodeGlyph.tsx:classifyDeviceKind]`: Evaluates device hints in fixed order (`firewall` -> `switch` -> `cloud` -> `host` -> `router`), and `[NetworkNodeGlyph.tsx:NetworkNodeGlyph]` sets `pointerEvents="none"` on the SVG group.
- `[NodeConfigureModal.tsx:NodeConfigureModal]`: When `node.status === "started"`, locks hardware/port/adapter controls and omits `properties` and `customAdapters` from `onSaveConfig`; when stopped, clamps QEMU `ram >= 64`, `cpus` in `1..16`, `adapters` in `1..32`, `cpu_throttling` in `0..800`, keeps at least `1` port on switches/hubs, and restricts cloud port deletion to `type === "udp"`.
- `[PacketCapturePanel.tsx:PacketCapturePanel]`: Filters captured packets case-insensitively across `protocol`, `src`, `dst`, and `info` while rendering `null` if `target` is `null`.
- `[QuizWidget.tsx:QuizWidget]`: Requires every question in `quiz` to be answered before submission (notifying via non-blocking `notifyToast` warning instead of native `alert`), locks selection after submit until reset, and marks `completed: true` when `score >= Math.ceil(quiz.length * 0.75)`.
- `[ToastContainer.tsx:ToastContainer]`: Ignores `"ns:toast"` events without `detail.message`, defaults `tone` to `"success"` and `durationMs` to `2600`, retains at most `4` visible toasts (`prev.slice(-3)` + new item), uses `@starting-style` `.ns-toast` transitions, and pauses/resumes remaining dismiss timers on hover or `document.hidden`.
- `[TopologyViewer.tsx:TopologyViewer]`: Clamps `zoom` to `[0.6, 2.2]`, enforces minimum `viewBox` dimensions of `640x360`, clamps context menu coordinates inside `containerRef`, and opens device consoles on double-click or `Enter`/`Space`.

## Side Effects
- `[AppShell.tsx:AppShell]`: Reads/writes `localStorage["ns_sidebar_collapsed"]`, fetches `/api/gns3/status`, `/api/progress`, `/api/settings`, and `/api/updates`, attaches `window` `"ns:progress-updated"` and `"keydown"` listeners, and runs a `30000` ms polling interval.
- `[AudioPlayer.tsx:AudioPlayer]`: Invokes browser `window.speechSynthesis` (`getVoices`, `onvoiceschanged`, `speak`, `pause`, `resume`, `cancel`) and schedules a `100` ms `setTimeout` on rate change while playing.
- `[CommandPalette.tsx:CommandPalette]`: Fetches `/api/search` on first open, schedules input focus via `setTimeout`, and triggers client-side navigation with `useRouter().push`.
- `[ConsoleTerminalModal.tsx:ConsoleTerminalModal]`: Opens an `EventSource` to `/api/gns3/console`, sends `POST /api/gns3/console` commands, dynamically imports `@xterm/xterm` and `@xterm/addon-fit`, registers `ResizeObserver`/`requestAnimationFrame`/`keydown` listeners, writes to `navigator.clipboard`, calls `launchExternalConsole`, and creates/revokes a `Blob` download URL for `.log` export.
- `[Gns3StudioCanvas.tsx:Gns3StudioCanvas]`: Attaches `window` `"keydown"` and `"click"` listeners, writes `telnet` commands to `navigator.clipboard` with a `1500` ms `setTimeout`, calls `launchExternalConsole`, and triggers parent GNS3 mutation callbacks (`onMoveNodes`, `onDropTemplate`, `onConnectPorts`, `onAddDrawing`, `onUpdateDrawing`, `onDeleteDrawing`, `onNodeAction`, `onBatchNodeAction`, `onLinkAction`, `onConfigureNode`, `onOpenConsole`).
- `[InfraHealthCard.tsx:InfraHealthCard]`: Fetches `/api/gns3/status` and `/api/assistant/config?discover=ollama`.
- `[LabTutorDrawer.tsx:LabTutorDrawer]`: Sends `POST /api/assistant` requests and consumes streaming `ReadableStream` responses.
- `[LessonOutlineClient.tsx:LessonOutlineClient]`: Attaches a passive `window` `"scroll"` listener and queries headings via `document.getElementById`.
- `[LinkFiltersModal.tsx:LinkFiltersModal]`: Submits link suspension and packet-filter updates via async `onSaveLink`.
- `[MarkdownRenderer.tsx:CodeBlockFrame]`: Copies code block text to `navigator.clipboard`, dispatches a toast via `notifyToast`, and runs an `1800` ms `setTimeout`.
- `[NodeConfigureModal.tsx:NodeConfigureModal]`: Invokes async `onStopNode` and `onSaveConfig` callbacks to mutate GNS3 node state.
- `[PacketCapturePanel.tsx:PacketCapturePanel]`: Polls `/api/gns3/capture` (`mode=inspect`) every `3500` ms via `setInterval` and invokes `onStopCapture`.
- `[QuizWidget.tsx:QuizWidget]`: Reads and posts `/api/progress`, triggers `window.alert` on incomplete submit, dispatches `window` `"ns:progress-updated"` event, and invokes `onCompleted`.
- `[ToastContainer.tsx:ToastContainer]`: Subscribes to `window` `"ns:toast"` events and schedules per-toast auto-dismiss timers via `setTimeout`.
- `[TopologyViewer.tsx:TopologyViewer]`: Registers `window` `"click"` and `"keydown"` listeners, copies `telnet` commands to `navigator.clipboard` with a `1500` ms `setTimeout`, launches external consoles via `launchExternalConsole`, and invokes parent action callbacks.

## Verification
- Run: `npm test`

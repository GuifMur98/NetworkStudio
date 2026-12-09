# GNS3 API Routes (`app/api/gns3`)

## Overview
Intermediate blueprint grouping all Next.js App Router API endpoints under `/api/gns3/*` that integrate NetworkStudio with the GNS3 server, Telnet device consoles, PCAP packet captures, lab deployment, and automated grading.

## Subdirectories & Boundaries
- `backup`: [./backup/README.md](./backup/README.md) - Captures running CLI configurations over Telnet from started nodes in a GNS3 project into a backup bundle.
- `capture`: [./capture/README.md](./capture/README.md) - Starts/stops GNS3 link packet captures and parses or downloads `.pcap` files.
- `catalog`: [./catalog/README.md](./catalog/README.md) - Inventories GNS3 emulator images across computes, uploads binaries, and registers/updates/deletes templates.
- `console`: [./console/README.md](./console/README.md) - Manages persistent TCP Telnet console sessions with IAC negotiation, JSON snapshots, and SSE live streaming.
- `deploy`: [./deploy/README.md](./deploy/README.md) - Deploys, starts, stops, resets, and injects initial CLI configs for curriculum labs, sandbox presets, and custom topologies.
- `evaluate`: [./evaluate/README.md](./evaluate/README.md) - Evaluates lab verification checks against live Telnet outputs or manual configs and records scores in SQLite.
- `node`: [./node/README.md](./node/README.md) - Controls individual GNS3 node lifecycle actions (`start`, `stop`, `reload`, `suspend`).
- `projects`: [./projects/README.md](./projects/README.md) - Lists, inspects, imports, exports, duplicates, updates, snapshots, and deletes GNS3 projects.
- `status`: [./status/README.md](./status/README.md) - Checks GNS3 server connectivity, version, template inventory, and project count.
- `studio`: [./studio/README.md](./studio/README.md) - Executes interactive topology canvas mutations (nodes, links, SVG drawings, and quick Telnet backups).
- `templates`: [./templates/README.md](./templates/README.md) - Verifies and optionally auto-repairs required NetworkStudio templates on a GNS3 server.

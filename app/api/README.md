# NetworkStudio API Routes (`app/api`)

## Overview
Intermediate blueprint grouping all Next.js App Router server endpoints under `/api/*`, covering AI tutoring and provider configuration, GNS3 lab orchestration and Telnet console streaming, OVA image management, user progress tracking, custom sandbox topologies, global search, runtime settings/backups, health checks, and GitHub update checks.

## Subdirectories & Boundaries
- `assistant`: [./assistant/README.md](./assistant/README.md) - AI technical tutor chat (SSE & JSON) with SQLite conversation history and Ollama/Gemini/local heuristic routing.
- `gns3`: [./gns3/README.md](./gns3/README.md) - GNS3 server integration routes (status, projects, studio, deploy, evaluate, console, capture, catalog, templates, node, backup).
- `health`: [./health/README.md](./health/README.md) - Lightweight process readiness, packaged mode, and uptime health check.
- `ova`: [./ova/README.md](./ova/README.md) - Local GNS3 VM `.ova` Range streaming, disk space inspection, and resumable background downloads.
- `progress`: [./progress/README.md](./progress/README.md) - Curriculum progress aggregation and persistence across lessons, lab tasks, subnetting streaks, and exam attempts.
- `sandbox`: [./sandbox/README.md](./sandbox/README.md) - CRUD persistence for custom sandbox topologies in SQLite and online GNS3 template listing.
- `search`: [./search/README.md](./search/README.md) - Unified search index across tools, CCNA/track lessons and labs, and technical manuals.
- `settings`: [./settings/README.md](./settings/README.md) - Public runtime settings, SQLite/env backup exports, GNS3 connectivity testing, and settings persistence/reset.
- `updates`: [./updates/README.md](./updates/README.md) - GitHub release/tag version check with SemVer comparison and 10-minute in-memory TTL cache.

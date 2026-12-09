# gns3

## Overview
Python 3 GNS3 REST API v2 automation utilities (using only the Python standard library) for registering/repairing required QEMU node templates on a GNS3 server and provisioning lab topologies defined in `content/ccna/labs/<slug>/lab.json`.

## Interface
- `[provision.py:load_env]` & `[setup_templates.py:load_env]` — Reads `.env.local` and `.env` from the repository root to populate `GNS3_HOST`, `GNS3_USER`, and `GNS3_PASS` if not already present in `os.environ`.
- `[provision.py:api_request]` & `[setup_templates.py:api_request]` — Executes HTTP Basic-authenticated JSON requests against `${GNS3_HOST}/v2{path}`.
- `[provision.py:get_templates]` — Queries `/templates` and returns a lowercase-name lookup dictionary.
- `[provision.py:provision_lab]` — Opens or creates project `NetworkStudio_<lab_slug>`, instantiates missing devices from matching GNS3 templates, wires missing links, optionally starts all nodes (`auto_start=True`), prints Telnet/Web UI endpoints, and returns `{"project_id", "nodes"}`.
- `[setup_templates.py:main]` — Verifies GNS3 server connectivity (`/version`), inspects `/templates`, repairs mismatched disk interface/console settings, and creates missing templates (`vios-l3`, `vios-l2`, `asav`, `fortigate`, `noble-linux`).

## Invariants
- `[provision.py:GNS3_HOST]` & `[setup_templates.py:GNS3_HOST]` — Default to `http://localhost:80` with user `admin` when environment variables are absent; `load_env` preserves already-defined `os.environ` keys.
- `[provision.py:provision_lab]` — Exits with status `1` if `content/ccna/labs/<lab_slug>/lab.json` is missing; treats node and link creation idempotently by skipping devices/links that already exist in the project.
- `[setup_templates.py:main]` — Exits with status `1` if `/version` fails; repairs existing templates when `hda_disk_interface == "none"` (setting `"virtio"`) or `console_type != "telnet"` across the 5 managed QEMU templates.

## Side Effects
- `[provision.py:provision_lab]` — Reads `.env*` and `content/ccna/labs/<lab_slug>/lab.json`; sends `POST` requests to GNS3 `/v2/projects`, `/open`, `/templates/{template_id}`, `/links`, and `/nodes/start`; prints connection details to stdout/stderr.
- `[setup_templates.py:main]` — Reads `.env*`; sends `PUT` and `POST` requests to GNS3 `/v2/templates` to repair or create appliance templates on the target server.

## Verification
- Run: `npm test`

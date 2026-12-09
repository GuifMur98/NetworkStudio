# data

## Overview
Static ESM dataset modules defining CCNA practice labs 02 through 26 across Modules 1–6. Consumed by `tools/generate-all-labs.mjs` to materialize `lab.json`, `guide.md`, and `solution.md` artifacts under `content/ccna/labs/`.

## Interface
- `[labs-batch1.mjs:labsBatch1]` — Array of 7 lab definitions (`lab-02-subnetting-y-vlsm` through `lab-08-descubrimiento-cdp-lldp`) covering Module 1 (`m01-fundamentos`) and Module 2 (`m02-acceso-a-la-red`).
- `[labs-batch2.mjs:labsBatch2]` — Array of 6 lab definitions (`lab-09-rutas-estaticas` through `lab-14-hsrp-gateway-redundante`) covering Module 3 (`m03-conectividad-ip`).
- `[labs-batch3.mjs:labsBatch3]` — Array of 12 lab definitions (`lab-15-dhcp-router` through `lab-26-integrador-sumarizacion-eigrp-nat`) covering Module 4 (`m04-servicios-ip`), Module 5 (`m05-seguridad`), and Module 6 (`m06-automatizacion`).

## Invariants
- `[labs-batch1.mjs:labsBatch1]`, `[labs-batch2.mjs:labsBatch2]`, `[labs-batch3.mjs:labsBatch3]` — Each exported lab entry conforms to the lab schema expected by `tools/generate-all-labs.mjs` and `tools/validate-content.mjs`: `slug`, `order`, `module`, `title`, `level`, `duration`, `summary`, `examTopics`, `credentials`, `devices`, `links`, `addressing`, `tasks`, `checks`, `guide`, and `solution`.
- `[labs-batch1.mjs:labsBatch1]`, `[labs-batch2.mjs:labsBatch2]`, `[labs-batch3.mjs:labsBatch3]` — `guide` and `solution` Markdown strings in these `.mjs` modules contain literal escaped sequence prefixes (`\\\#`, `\\\\\\\\\text`, `\\\,`) and must be kept consistent with `tools/clean_batch.py` or `tools/labs_spec_*.py` if regenerated.

## Side Effects
- None

## Verification
- Run: `npm test` and `npm run validate`

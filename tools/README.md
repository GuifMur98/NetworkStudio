# tools

## Overview
Content authoring, validation, static diagnostic, and GitFlow release automation utilities for NetworkStudio. This package houses the primary `validate-content.mjs` integrity gate, Python/Node generators for CCNA labs, lessons, technical manuals, and exam banks, ad-hoc maintenance/repair scripts, and links to the `./data` lab batch definitions and `./gns3` server provisioning tools.

## Interface
- `[validate-content.mjs:fail]`, `[validate-content.mjs:readJson]`, `[validate-content.mjs:parseFrontmatter]`, `[validate-content.mjs:TEMPLATES]` — Content validator CLI (`npm run validate`) checking CCNA modules/lessons, CCNA labs, multi-track labs/lessons under `content/tracks/`, technical manuals under `content/manuals/`, and exam banks under `content/exams/`.
- `[generate-all-labs.mjs:allNewLabs]` — ESM CLI generator importing `labsBatch1`, `labsBatch2`, and `labsBatch3` from `./data/` to write `lab.json`, `guide.md`, and `solution.md` under `content/ccna/labs/<slug>/`.
- `[build_all_labs.py:all_labs]` — Python CLI generator combining `LABS_M1_M2`, `LABS_M3`, and `LABS_M4_M5_M6` to emit `lab.json`, `guide.md`, and `solution.md` under `content/ccna/labs/<slug>/`.
- `[labs_spec_m1_m2.py:LABS_M1_M2]`, `[labs_spec_m3.py:LABS_M3]`, `[labs_spec_m4_m5_m6.py:LABS_M4_M5_M6]`, `[labs_data_p1.py:LABS_P1]` — Python lab specification lists for CCNA Modules 1–6 (Labs 02–26; `labs_data_p1.py` holds Labs 02–03: `lab-02-subnetting-y-vlsm` and `lab-03-ipv6-y-rutas-estaticas`).
- `[lessons_m2.py:LESSONS_M2]`, `[lessons_m3.py:LESSONS_M3]`, `[lessons_m4.py:LESSONS_M4]`, `[lessons_m5_m6.py:LESSONS_M5]`, `[lessons_m5_m6.py:LESSONS_M6]` — Python lesson specification lists containing `filename` and Markdown `content` (YAML frontmatter, 4-question quizzes, theory, and checklists).
- `[write_m2.py:out_dir]`, `[write_m3.py:out_dir]`, `[write_m4.py:out_dir]`, `[write_m5_m6.py:base_dir]` — Python writers outputting `LESSONS_M2`–`LESSONS_M6` Markdown files into `content/ccna/modules/<module>/`.
- `[build_manuals_and_exam.py:MANUALS]` & `[build_manuals_and_exam.py:EXAM_DATA]` — Python generator emitting 4 technical manuals into `content/manuals/` and the 15-question `ccna-practice.json` exam bank into `content/exams/`.
- `[check_json.mjs:checkJson]` & `[check_json.py:base_dirs]` — Recursive workspace `.json` syntax validators skipping `node_modules`, `.next`, and `.git`.
- `[clean_batch.py:filename]`, `[fix_23_25.py:p23]`, `[fix_addr.py:text]`, `[parse_labs.py:pattern]` — Maintenance scripts for unescaping `tools/data/labs-batch*.mjs`, inserting missing `## Direccionamiento` sections into `lab-23`/`lab-25` or `labs_spec_m4_m5_m6.py`, and regex-scanning batch files.
- `[find_jsx_gt.py:line]` & `[find_l4c6.py:lines]` — Workspace diagnostic scripts scanning `.tsx` files for unquoted `>=` expressions and inspecting line 4 of source/config files.
- `[release.ps1:Version]` — GitFlow release PowerShell script (`-Version X.Y.Z`) running tests/validation/typecheck/build, bumping `package.json` and `desktop/package.json`, updating `CHANGELOG.md`, tagging `v$Version`, and merging between `release/v$Version`, `main`, and `develop`.
- Subdirectory [./data/README.md](./data/README.md) — Static ESM lab batch definitions (`labs-batch1.mjs`, `labs-batch2.mjs`, `labs-batch3.mjs`).
- Subdirectory [./gns3/README.md](./gns3/README.md) — Python GNS3 v2 REST API template setup (`setup_templates.py`) and lab provisioning (`provision.py`).

## Invariants
- `[validate-content.mjs:TEMPLATES]` & `[validate-content.mjs:requiredModules]` — Exits with status `1` on any validation error: CCNA modules must define `slug`, `order`, `title`, `domain`, `weight`, `description`; CCNA and track lessons require `title`, `order`, `duration`, `objectives`, 3–4 four-option `quiz` items, `>= 700` words, at least one table and code block, `## Errores comunes`, `## Checklist antes de avanzar`, and no `TODO`/`TBD`/`Lorem ipsum`/`[pendiente]` markers; CCNA and track labs validate `TEMPLATES`, `checks[]` (including `checks[].regex` accepted as `string | string[]`), `solution.md` (strictly `>= 70` words), and `guide.md` containing all `##` sections (`Objetivos`, `Topología`, `Direccionamiento`, `Tareas`, `Verificación`, plus `Preguntas de repaso` in tracks); and manuals under `content/manuals/` require `>= 1,250` words, at least 2 tables, 2 code blocks, and a valid `/illustrations/manuals/*.svg` illustration under `public/`.
- `[build_all_labs.py:meta]` & `[generate-all-labs.mjs:labJsonContent]` — Always strip inline `guide`/`solution` prose into `guide.md` and `solution.md` while storing `"guide": "guide.md"` and `"solution": "solution.md"` inside `lab.json`.
- `[release.ps1:Status]` & `[release.ps1:Version]` — Requires a semantic version (`^\d+\.\d+\.\d+$`), a clean git working tree (`git status --porcelain` empty), and passing `npm test && npm run validate && npx tsc --noEmit && npm run build` before mutating version manifests or git branches (automatically checking out `develop` if started on another branch).

## Side Effects
- `[build_all_labs.py:lab_json_path]` & `[generate-all-labs.mjs:LABS_DIR]` — Create directories and overwrite `lab.json`, `guide.md`, and `solution.md` files under `content/ccna/labs/`.
- `[write_m2.py:p]`, `[write_m3.py:p]`, `[write_m4.py:p]`, `[write_m5_m6.py:p]` — Create module directories and overwrite lesson `.md` files under `content/ccna/modules/`.
- `[build_manuals_and_exam.py:exam_path]` — Creates `content/manuals/` and `content/exams/` and overwrites manual `.md` files and `content/exams/ccna-practice.json`.
- `[clean_batch.py:filename]`, `[fix_23_25.py:p23]`, `[fix_addr.py:text]` — Overwrite `tools/data/labs-batch*.mjs`, `content/ccna/labs/lab-23*/guide.md`, `lab-25*/guide.md`, and `tools/labs_spec_m4_m5_m6.py` in place when run.
- `[release.ps1:ChangelogPath]` — Modifies `package.json`, `desktop/package.json`, and `CHANGELOG.md`, and executes mutating git commands (`checkout`, `add`, `commit`, `merge --no-ff`, `tag -a`, `branch -d`).

## Verification
- Run: `npm test` and `npm run validate`

# scripts

## Overview
Build and packaging automation scripts for producing Windows desktop distributions of NetworkStudio.

## Interface
- `[build-exe.ps1:RootDir]` — PowerShell script (`scripts/build-exe.ps1`, invoked via root `npm run dist:win`) implementing a 5-step pipeline:
  1. Content and TypeScript validation (`npm run validate && npx tsc --noEmit`).
  2. Next.js standalone production build (`NEXT_STANDALONE="1"`, `npx next build`).
  3. Staging assembly into `desktop/staging/{standalone,content,node-runtime}`.
  4. Desktop Electron dependency check/install (`desktop/node_modules`).
  5. Windows executable packaging (`npx electron-builder --win --publish never`).

## Invariants
- `[build-exe.ps1:ErrorActionPreference]` — Sets `$ErrorActionPreference = "Stop"` and checks `$LASTEXITCODE -ne 0` after every external build command (`npm run validate`, `npx tsc`, `npx next build`, `npm install`, `electron-builder`), throwing immediately on failure.
- `[build-exe.ps1:robocopy]` — Explicitly excludes `.env`, `.env.local`, `.env.*.local`, `data`, `content`, `desktop`, `dist`, `tools`, `.git`, `.next-dev`, `public/OVA-GNS3`, and VM disk images (`*.ova`, `*.ovf`, `*.vmdk`, `*.qcow2`) from `desktop/staging/standalone` so credentials, duplicate directories, and large VM images are never shipped in the desktop bundle.

## Side Effects
- `[build-exe.ps1:Remove-Item]` & `[build-exe.ps1:Copy-Item]` — Deletes and recreates `.next` and `desktop/staging`, copies static/public assets and `content/` into `desktop/staging`, and copies the local `node.exe` binary into `desktop/staging/node-runtime/node.exe`.
- `[build-exe.ps1:NODE_OPTIONS]` — Temporarily sets `NEXT_STANDALONE` and `NODE_OPTIONS="--dns-result-order=ipv4first"`, installs `desktop/node_modules` if absent, and writes NSIS Setup and Portable `.exe` artifacts into `dist/`.

## Verification
- Run: `npm test` (`tests/core.test.mjs` + `tests/security-api.test.mjs`) and `npm run validate`

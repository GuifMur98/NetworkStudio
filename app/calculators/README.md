# Network Calculators Route (`app/calculators`)

## Overview
App Router page hosting the 8-in-1 IPv4/IPv6 network engineering calculator suite (`NetworkCalculators`) for subnetting, VLSM, CIDR, wildcard masks, route summarization, EUI-64, binary conversion, and subnet reference tables.

## Interface
- `metadata` — static Next.js route metadata `[page.tsx:metadata]`
- `CalculatorsPage()` (default export server component) — renders the page header and `<NetworkCalculators />` `[page.tsx:CalculatorsPage]`

## Invariants
- None `[page.tsx:CalculatorsPage]`.

## Side Effects
- None `[page.tsx:CalculatorsPage]`.

## Verification
- Run: `npm test`

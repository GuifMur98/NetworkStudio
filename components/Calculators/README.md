# Calculators

## Overview
Interactive client-side networking calculator suite providing eight IPv4/IPv6 calculation and reference views (IPv4 subnetting, VLSM planning, CIDR conversion, OSPF/ACL wildcard masks, route summarization, IPv6 EUI-64 generation, IP-to-binary bit breakdown, and a master `/8`–`/32` subnet table) backed by pure utilities in `@/lib/subnet-utils`.

## Interface
- `[NetworkCalculators.tsx:NetworkCalculators]`: Exported React client component rendering an 8-tab UI (`subnet`, `vlsm`, `cidr`, `wildcard`, `summarization`, `ipv6`, `binary`, `table`) powered by `calculateSubnet`, `calculateVLSM`, `getWildcard`, `summarizeRoutes`, `macToEUI64`, `cidrToMask`, `cidrToWildcard`, and `SUBNET_TABLE`.

## Invariants
- `[NetworkCalculators.tsx:NetworkCalculators]`: The VLSM planner defaults an unparseable base block prefix to `/24` (`parseInt(baseCidrStr, 10) || 24`) and clamps/defaults each subnet requirement's `hostsNeeded` to at least `2` (`min="2"`, `parseInt(e.target.value, 10) || 2`).
- `[NetworkCalculators.tsx:NetworkCalculators]`: The IPv4 subnet calculator tab bounds the CIDR slider to `8..30`, while the CIDR converter tab bounds it to `0..32` and displays `0` usable hosts when `subnetCidr >= 31`.
- `[NetworkCalculators.tsx:NetworkCalculators]`: The IP-to-binary tab displays at most 4 octets (`octets.slice(0, 4)`), defaulting non-numeric octets to `0`.

## Side Effects
- None

## Verification
- Run: `npm test`

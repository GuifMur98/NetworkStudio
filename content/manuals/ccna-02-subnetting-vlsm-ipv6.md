---
title: "CCNA 02 · Manual Maestro de Subnetting IPv4, VLSM, Wildcard e IPv6"
order: 6
category: "Cisco CCNA"
description: "Guía definitiva de direccionamiento IP para certificación: potencias de 2, tabla rápida /24–/32, VLSM paso a paso, sumarización CIDR, Wildcard y direccionamiento IPv6/EUI-64."
readTimeMinutes: 35
---

# Manual Maestro: Subnetting IPv4, VLSM e IPv6

## 1. Tabla Maestra de Prefijos CIDR (`/24` a `/32`)

Memorizar esta tabla resuelve el 90% de preguntas de subneteo en menos de 20 segundos:

| Prefijo | Máscara Decimal | Salto (Block Size) | Total IPs | Hosts Utilizables | Wildcard |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/24` | `255.255.255.0` | `256` (1 red) | `256` | `254` | `0.0.0.255` |
| `/25` | `255.255.255.128` | `128` | `128` | `126` | `0.0.0.127` |
| `/26` | `255.255.255.192` | `64` | `64` | `62` | `0.0.0.63` |
| `/27` | `255.255.255.224` | `32` | `32` | `30` | `0.0.0.31` |
| `/28` | `255.255.255.240` | `16` | `16` | `14` | `0.0.0.15` |
| `/29` | `255.255.255.248` | `8` | `8` | `6` | `0.0.0.7` |
| `/30` | `255.255.255.252` | `4` | `4` | `2` (WAN P2P) | `0.0.0.3` |
| `/31` | `255.255.255.254` | `2` | `2` | `2` (RFC 3021 P2P) | `0.0.0.1` |
| `/32` | `255.255.255.255` | `1` | `1` | Host único / Loopback | `0.0.0.0` |

---

## 2. Reglas de Compresión y Tipos de Direcciones IPv6

Una dirección IPv6 mide **128 bits** (8 hextetos de 16 bits en hexadecimal):
1. **Omitir ceros a la izquierda** dentro de cada hexteto (`0db8` → `db8`, `0000` → `0`).
2. **Reemplazar la secuencia continua más larga de hextetos `0` por `::`** (máximo **una** vez por dirección).

Ejemplo:
`2001:0db8:0000:0000:0001:0000:0000:0050` → `2001:db8::1:0:0:50`

### Rangos Clave IPv6 en CCNA:
- **Global Unicast (GUA)**: `2000::/3` (`2001:...`, `2xxx:...`) — enrutables en Internet.
- **Unique Local (ULA)**: `fc00::/7` (en la práctica `fd00::/8`) — equivalente privado a RFC 1918.
- **Link-Local (LLA)**: `fe80::/10` — obligatoria en toda interfaz IPv6; no enrutable fuera del enlace.
- **Multicast**: `ff00::/8` (`ff02::1` todos los nodos, `ff02::2` todos los routers, `ff02::5` / `ff02::6` OSPFv3).

---

## 3. Cálculo Rápido de EUI-64 (Interface ID de 64 bits desde MAC)

1. Divide la MAC de 48 bits (`AA:BB:CC:DD:EE:FF`) por la mitad e inserta **`FF:FE`**: `AA:BB:CC:FF:FE:DD:EE:FF`.
2. **Invierte el 7º bit (bit U/L)** del primer byte (`AA`):
   - Ejemplo: `02` (`0000 0010`) ↔ `00` (`0000 0000`). Truco rápido: suma o resta `2` al segundo dígito hex según si el bit es 0 o 1.

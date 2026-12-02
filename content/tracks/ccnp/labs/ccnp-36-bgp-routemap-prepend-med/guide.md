# BGP Dual-ISP: Local Preference, AS-Path Prepend y MED con Route-Maps

## Objetivos

- Controla tráfico saliente vía Local Preference hacia ISP1 y tráfico entrante vía AS-Path Prepend hacia ISP2 en un borde eBGP Dual-Homed.
- Aplicar configuraciones CLI de nivel profesional y validar tablas de control/estado.
- Diagnosticar posibles asimetrías o bloqueos mediante comandos `show` / `diagnose` / `ss`.

## Topología

Equipos en GNS3: **EDGE-R1** (`vios-l3`), **ISP1** (`vios-l3`), **ISP2** (`vios-l3`).

**Enlaces:**
- `EDGE-R1` (puerto `0`) ↔ `ISP1` (puerto `0`)
- `EDGE-R1` (puerto `1`) ↔ `ISP2` (puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `EDGE-R1` | `Gi0/0` | `203.0.113.2/30` | `—` |
| `EDGE-R1` | `Gi0/1` | `198.51.100.2/30` | `—` |
| `EDGE-R1` | `Loopback0` | `192.0.2.1/24` | `—` |
| `ISP1` | `Gi0/0` | `203.0.113.1/30` | `—` |
| `ISP2` | `Gi0/0` | `198.51.100.1/30` | `—` |

## Tareas

1. Levantar sesiones eBGP entre EDGE-R1 (AS 65100), ISP1 (AS 65001) e ISP2 (AS 65002).
2. Aplicar route-map IN en ISP1 fijando local-preference 200.
3. Aplicar route-map OUT en ISP2 añadiendo 'set as-path prepend 65100 65100 65100'.

## Verificación

- En `EDGE-R1`: `show ip bgp` (espera: `200`, `65001`)
- En `ISP2`: `show ip bgp` (espera: `65100 65100 65100`)

## Preguntas de repaso

- **¿Qué comandos validan que el plano de control convergió correctamente?** Revisa las salidas indicadas en la sección de Verificación.
- **¿Cómo comprobarías tráfico real de extremo a extremo?** Inicia captura PCAP en el enlace troncal o ejecuta `ping` / `traceroute` / `curl` entre extremos.

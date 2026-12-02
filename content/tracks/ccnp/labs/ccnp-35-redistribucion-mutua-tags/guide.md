# Redistribución Mutua de 2 Puntos (OSPF ↔ EIGRP) con Route Tags

## Objetivos

- Conecta dominios OSPF y EIGRP a través de dos routers frontera ASBR usando Route-Maps y Route Tags para prevenir domain routing loops.
- Aplicar configuraciones CLI de nivel profesional y validar tablas de control/estado.
- Diagnosticar posibles asimetrías o bloqueos mediante comandos `show` / `diagnose` / `ss`.

## Topología

Equipos en GNS3: **OSPF-CORE** (`vios-l3`), **ASBR1** (`vios-l3`), **ASBR2** (`vios-l3`), **EIGRP-CORE** (`vios-l3`).

**Enlaces:**
- `OSPF-CORE` (puerto `0`) ↔ `ASBR1` (puerto `0`)
- `OSPF-CORE` (puerto `1`) ↔ `ASBR2` (puerto `0`)
- `ASBR1` (puerto `1`) ↔ `EIGRP-CORE` (puerto `0`)
- `ASBR2` (puerto `1`) ↔ `EIGRP-CORE` (puerto `1`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `OSPF-CORE` | `Loopback0` | `10.10.1.1/24` | `—` |
| `OSPF-CORE` | `Gi0/0` | `172.16.1.1/30` | `—` |
| `ASBR1` | `Gi0/0` | `172.16.1.2/30` | `—` |
| `ASBR1` | `Gi0/1` | `172.16.2.1/30` | `—` |
| `EIGRP-CORE` | `Loopback0` | `10.20.1.1/24` | `—` |
| `EIGRP-CORE` | `Gi0/0` | `172.16.2.2/30` | `—` |

## Tareas

1. Configurar OSPF área 0 entre OSPF-CORE, ASBR1 y ASBR2; EIGRP AS 100 entre ASBR1, ASBR2 y EIGRP-CORE.
2. Crear route-map TAG_FROM_EIGRP (deny tag 110, permit set tag 90) y TAG_FROM_OSPF (deny tag 90, permit set tag 110).
3. Redistribuir mutuamente en ASBR1 y ASBR2 usando ambos Route-Maps y verificar ausencia de re-anuncios con tag.

## Verificación

- En `OSPF-CORE`: `show ip route ospf` (espera: `10.20.1.0`)
- En `EIGRP-CORE`: `show ip route eigrp` (espera: `10.10.1.0`)
- En `ASBR1`: `show route-map` (espera: `TAG_FROM_EIGRP`, `TAG_FROM_OSPF`)

## Preguntas de repaso

- **¿Qué comandos validan que el plano de control convergió correctamente?** Revisa las salidas indicadas en la sección de Verificación.
- **¿Cómo comprobarías tráfico real de extremo a extremo?** Inicia captura PCAP en el enlace troncal o ejecuta `ping` / `traceroute` / `curl` entre extremos.

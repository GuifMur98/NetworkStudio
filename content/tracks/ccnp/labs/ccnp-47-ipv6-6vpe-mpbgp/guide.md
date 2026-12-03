# Servicio Dual-Stack IPv6 VPN sobre Core IPv4 MPLS (6VPE)

## Objetivos
- Transporta rutas IPv6 VPNv6 de cliente sobre un núcleo MPLS LDP IPv4 utilizando MP-BGP address-family vpnv6.
- Configurar, verificar y validar por CLI los resultados exigidos (Experto · ~50 min).
- Recursos recomendados en GNS3: **3 GB RAM (3x vios-l3)**.

## Topología
**PE1** (`vios-l3`), **P1** (`vios-l3`), **PE2** (`vios-l3`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| PE1 | `Loopback0` | `10.0.0.1/32` | — |
| P1 | `Loopback0` | `10.0.0.2/32` | — |
| PE2 | `Loopback0` | `10.0.0.3/32` | — |

## Tareas
1. Configurar MPLS LDP y OSPF IPv4 en el core (PE1–P1–PE2).
2. Definir VRF 'CUST-V6' con RD 65000:6 y Route-Target 65000:6 en address-family ipv6.
3. Levantar sesión MP-BGP vpnv6 unicast entre PE1 y PE2.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **PE1**: `show bgp vpnv6 unicast all summary` *(50 pts)*
- **PE1**: `show mpls ldp neighbor` *(50 pts)*

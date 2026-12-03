# Data Center Spine-Leaf con Cisco Nexus 9000v y VXLAN EVPN

## Objetivos
- Despliega Spine IOSv/BGP y Leaf Nexus 9000v VTEP configurando OSPF underlay, interfaz NVE VXLAN y BGP EVPN L2VPN.
- Configurar, verificar y validar por CLI los resultados exigidos (Experto · ~60 min).
- Recursos recomendados en GNS3: **8 GB RAM (nexus9300v64 + vios-l3 Spine)**.

## Topología
**SPINE1** (`vios-l3`), **LEAF1** (`nexus9300v64-10-4-2-f`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| SPINE1 | `Gi0/0 / Lo0` | `10.0.1.1/30 / 10.250.0.1/32` | — |
| LEAF1 | `Eth1/1 / Lo0` | `10.0.1.2/30 / 10.250.0.2/32` | — |

## Tareas
1. Habilitar OSPF área 0 entre SPINE1 (Lo0 10.250.0.1/32) y LEAF1 (Lo0 10.250.0.2/32).
2. Activar en LEAF1 'feature ospf', 'feature bgp', 'feature nv overlay', 'nv overlay evpn' y crear interfaz 'nve1'.
3. Mapear VLAN 100 al VNI 10100 y configurar peer BGP L2VPN EVPN hacia SPINE1.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **LEAF1**: `show nve interface` *(50 pts)*
- **LEAF1**: `show bgp l2vpn evpn summary` *(50 pts)*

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

## Preguntas de repaso
1. **¿Qué función cumple la interfaz lógica `nve1` (Network Virtualization Edge) en Nexus 9000?**  
   Actúa como punto de terminación VTEP donde se encapsulan y desencapsulan las tramas Ethernet dentro de paquetes VXLAN UDP/4789 usando la IP de `Loopback0` como origen del túnel.
2. **¿Por qué se prefiere `host-reachability protocol bgp` frente al aprendizaje por inundación (flood-and-learn)?**  
   Porque BGP EVPN (Route Type 2 MAC/IP) anuncia proactivamente las direcciones MAC y IP de los hosts en el plano de control, eliminando la inundación innecesaria de ARP/Broadcast en el underlay.
3. **¿Qué función tiene `ingress-replication protocol bgp` dentro de `member vni 10100`?**  
   Permite que el VTEP descubra automáticamente todos los demás VTEPs remotos vía BGP EVPN Route Type 3 (Inclusive Multicast) para replicar tráfico BUM (Broadcast, Unknown Unicast, Multicast) sin requerir Multicast PIM en el underlay.

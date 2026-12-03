---
title: "Data Center Fabric: Spine-Leaf, Underlay OSPF y VXLAN BGP EVPN"
order: 13
duration: 45
objectives:
  - "Diseñar un Data Center Spine-Leaf con ruteo L3 ECMP en el underlay frente a spanning-tree clásico."
  - "Comprender cómo VXLAN encapsula tramas Ethernet L2 sobre UDP (4789) usando VNIs y plano de control BGP EVPN."
examTopics: ["ENCOR-2.3", "SPCOR-3.2"]
lab: "ccnp-43-vxlan-bgp-evpn-spine-leaf"
quiz:
  - q: "¿Qué puerto UDP estándar utiliza la encapsulación VXLAN (RFC 7348) para transportar tramas L2 sobre una red L3?"
    options:
      - "UDP 4789"
      - "TCP 179"
      - "UDP 5246"
      - "UDP 500"
    answer: 0
    explain: "Los VTEPs encapsulan tramas Layer 2 añadiendo encabezado VXLAN (VNI de 24 bits) + UDP destino 4789 + IP externa."
  - q: "¿Cuál es el rol del VTEP (VXLAN Tunnel Endpoint) en una arquitectura Spine-Leaf?"
    options:
      - "Encapsular y desencapsular tráfico entre dominios VLAN locales y túneles VXLAN"
      - "Ejecutar únicamente STP RPVST+ entre Leafs"
      - "Generar certificados TLS externos"
      - "Filtrar tráfico HTTP capa 7"
    answer: 0
    explain: "Normalmente los switches Leaf actúan como VTEPs conectando servidores y encapsulando hacia el fabric IP."
  - q: "¿Qué beneficio aporta BGP EVPN (Route Type 2/3/5) sobre el aprendizaje VXLAN por Flood-and-Learn multicast?"
    options:
      - "Aprende direcciones MAC/IP en plano de control eliminando flooding desconocido innecesario"
      - "Aumenta los saltos de TTL a 512"
      - "Desactiva las rutas estáticas"
      - "Obliga a usar switches Hub"
    answer: 0
    explain: "EVPN Type-2 anuncia MAC/IP vía MP-BGP entre VTEPs evitando broadcast ARP innecesario en el núcleo."
  - q: "¿Cuántos identificadores únicos de segmento lógico permite el campo VNI de 24 bits de VXLAN frente a 12 bits de 802.1Q?"
    options:
      - "Hasta 16 millones (~16,777,216) de VNIs frente a 4094 VLANs"
      - "Exactamente 4096"
      - "65535"
      - "256"
    answer: 0
    explain: "2^24 = 16,777,216 identificadores VXLAN, resolviendo la limitación de multitenancy de IEEE 802.1Q."
---
## Overlay SD-Access y Data Center EVPN

Las arquitecturas modernas separan el **Underlay IP** (enrutamiento puro ECMP con OSPF/IS-IS o eBGP sin Spanning-Tree entre Spine y Leaf) del **Overlay VXLAN**, donde cada VLAN o VRF se mapea a un **VNI (24 bits)**.

| Tipo Ruta EVPN | Contenido Anunciado | Uso Principal |
| :--- | :--- | :--- |
| **Type 2** | MAC + IP de Hosts | Movilidad VM, Supresión ARP |
| **Type 3** | Inclusive Multicast Ethernet Tag | Replicación BUM (Broadcast/Unknown/Multicast) |
| **Type 5** | Prefijo IP Subnet | Ruteo L3 Inter-VRF sobre Overlay |

```cisco
feature nv overlay
feature vn-segment-vlan-based
nv overlay evpn
vlan 100
 vn-segment 10100
interface nve1
 no shutdown
 host-reachability protocol bgp
 source-interface loopback0
 member vni 10100
  ingress-replication protocol bgp
```

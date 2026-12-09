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
## Para qué sirve este tema

Los centros de datos modernos superan ampliamente los límites del diseño tradicional basado en Spanning Tree Protocol (STP), que bloquea enlaces redundantes y limita la segmentación a `4094` VLANs. La arquitectura **Spine-Leaf (Clos)** combinada con **VXLAN** y **BGP EVPN** elimina STP del fabric, habilita **ECMP** en todos los enlaces ascendentes, soporta más de `16 millones` de segmentos lógicos y permite migrar cargas de trabajo entre racks conservando su IP y su puerta de enlace.

## Diseño Spine-Leaf y Underlay L3 ECMP

En una topología **Spine-Leaf**:
- Cada switch **Leaf** (ToR, *Top-of-Rack*) se conecta a **todos** los switches **Spine**, sin enlaces directos Leaf-to-Leaf ni Spine-to-Spine, garantizando latencia predecible de dos saltos entre cualquier par de servidores.
- Todos los enlaces Spine-Leaf son interfaces enrutadas **L3** (`no switchport`) ejecutando **OSPF**, **IS-IS** o **eBGP** para anunciar exclusivamente las `Loopback` del Underlay con **ECMP (Equal-Cost Multi-Path)** activo.
- Es obligatorio elevar la **MTU física** en todo el Underlay (típicamente a `9216` bytes Jumbo Frames), ya que la encapsulación VXLAN añade `50 bytes` de cabecera (`14` Ethernet externa + `20` IP externa + `8` UDP + `8` VXLAN) que fragmentarían paquetes estándar de `1500` bytes.

## Plano de datos VXLAN y plano de control BGP EVPN

**VXLAN (RFC 7348)** encapsula tramas Ethernet L2 dentro de **UDP puerto `4789`** entre dispositivos **VTEP (VXLAN Tunnel Endpoint)** ubicados habitualmente en los switches **Leaf** (interfaz `nve1`). El identificador **VNI (24 bits)** permite `16,777,216` segmentos separados en **L2 VNI** (VLAN local) y **L3 VNI** (VRF para ruteo inter-VLAN).

Frente al antiguo aprendizaje *Flood-and-Learn* dependiente de multicast, **MP-BGP EVPN (RFC 7432)** traslada el aprendizaje MAC/IP al plano de control (usando los Spine como Route Reflectors EVPN):

| Tipo de ruta EVPN | Contenido anunciado | Función principal en el Fabric |
| :--- | :--- | :--- |
| **Route Type 2** | MAC + IP del host + L2/L3 VNI | Aprendizaje proactivo MAC/IP, movilidad VM y **Supresión ARP** |
| **Route Type 3** | Inclusive Multicast Ethernet Tag | Descubre VTEPs del mismo VNI para replicar tráfico **BUM** (Ingress Replication) |
| **Route Type 4** | Ethernet Segment Route | Elección de Designated Forwarder en multihoming **ESI All-Active** |
| **Route Type 5** | Prefijo IP Subnet + L3 VNI | Anuncio de subredes IP y ruteo **L3 Inter-VRF** hacia WAN o firewalls |

Además, EVPN habilita **Distributed Anycast Gateway**: todos los Leafs comparten la **misma IP y MAC virtual** en la SVI de cada VLAN (`fabric forwarding mode anycast-gateway`), evitando tráfico hairpinned cuando una máquina virtual cambia de rack.

## Configuración y verificación en Cisco NX-OS (Leaf VTEP)

```text
feature ospf
feature bgp
feature interface-vlan
feature vn-segment-vlan-based
feature nv overlay
nv overlay evpn
!
fabric forwarding anycast-gateway-mac 0000.2222.3333
!
vlan 100
 name APP_WEB
 vn-segment 10100
vlan 900
 name L3_VNI_TENANT_A
 vn-segment 50900
!
vrf context TENANT_A
 vni 50900
 rd auto
 address-family ipv4 unicast
  route-target both auto
  route-target both auto evpn
!
interface Vlan100
 no shutdown
 vrf member TENANT_A
 ip address 10.100.10.1/24
 fabric forwarding mode anycast-gateway
!
interface nve1
 no shutdown
 host-reachability protocol bgp
 source-interface loopback1
 member vni 10100
  suppress-arp
  ingress-replication protocol bgp
 member vni 50900 associate-vrf
!
router bgp 65001
 neighbor 10.255.0.101 remote-as 65001
  update-source loopback0
  address-family l2vpn evpn
   send-community extended
```

Comandos esenciales para auditar pares VTEP, VNIs asociados y aprendizaje MAC vía BGP:

```text
LEAF1# show nve peers
LEAF1# show nve vni
LEAF1# show bgp l2vpn evpn summary
LEAF1# show l2route evpn mac all
LEAF1# show ip arp suppression-cache detail
```

## Symmetric IRB vs Asymmetric IRB y Supresión ARP en BGP EVPN

En un fabric **VXLAN BGP EVPN**, el tráfico dentro de la misma subred (**Intra-Subnet L2**) viaja encapsulado con el **L2 VNI** (`10100`). Cuando dos servidores en VLANs distintas (`Vlan100` → `Vlan200`) dentro del mismo inquilino (`TENANT_A`) se comunican (**Inter-Subnet L3**), Cisco NX-OS implementa **Symmetric IRB** (*Integrated Routing and Bridging*):

1. El **Leaf origen** realiza *routing* desde la SVI `Vlan100` hacia el **L3 VNI** (`50900`) de `TENANT_A`, encapsulando el paquete con el L3 VNI y la MAC del router de destino (*Router MAC* anunciada en Route Type 2/5).
2. El **Leaf destino** recibe la trama en el L3 VNI `50900`, desencapsula y enruta localmente hacia la SVI `Vlan200` destino hasta el servidor final.
3. Frente a *Asymmetric IRB* (que exige configurar **todas** las VLANs en **todos** los switches Leaf aunque no tengan servidores conectados), **Symmetric IRB** escala masivamente porque cada Leaf solo aloja localmente las VLANs que realmente tiene conectadas y el L3 VNI común sirve de tránsito para todo el *Tenant*.

### Supresión ARP y Detección de Movilidad (MAC Mobility)
Cuando un servidor envía un *ARP Request*, el Leaf VTEP intercepta la trama localmente en lugar de inundarla por todo el fabric: si ya conoce la entrada MAC/IP vía **BGP EVPN Route Type 2**, responde directamente mediante *Proxy ARP* (`suppress-arp`), eliminando tormentas de broadcast. Si una máquina virtual realiza *vMotion* hacia otro rack, el nuevo Leaf anuncia la misma MAC incrementando la comunidad extendida **MAC Mobility Sequence Number**, haciendo que toda la red actualice su ruta al instante.

### Ejemplo de Salida Real en Leaf VTEP (`show nve peers` / `show bgp l2vpn evpn`)
```text
LEAF1# show nve peers
Interface Peer-IP          State LearnType Uptime   Router-Mac
--------- ---------------  ----- --------- -------- -----------------
nve1      10.255.0.12      Up    CP        02:14:08 5000.0002.0007
nve1      10.255.0.13      Up    CP        02:14:05 5000.0003.0007
```
El campo `LearnType: CP` confirma que el VTEP está aprendiendo pares y direcciones mediante **Control Plane (BGP EVPN)** y no mediante inundación clásica *Data Plane* (`DP`).

## Errores comunes

- Mantener la **MTU por defecto (`1500` bytes)** en los enlaces Spine-Leaf: las tramas de `1500` bytes con DF-bit activo se descartarán al añadir los `50 bytes` de VXLAN.
- Olvidar `send-community extended` bajo `address-family l2vpn evpn` hacia el Spine RR: se pierden los Route Targets y el atributo de encapsulación VXLAN.
- Configurar diferente `fabric forwarding anycast-gateway-mac` entre switches Leaf, rompiendo la tabla ARP de los servidores tras migrar.
- Omitir `host-reachability protocol bgp` dentro de `interface nve1`, dejando el túnel VXLAN sin integración con EVPN.

## Checklist antes de avanzar

- [ ] Explicar por qué Spine-Leaf elimina STP y aprovecha ECMP en el Underlay L3.
- [ ] Calcular la sobrecarga VXLAN (`50 bytes`, UDP `4789`) y justificar la MTU de `9216`.
- [ ] Diferenciar **EVPN Route Type 2** (MAC/IP), **Type 3** (IMET/BUM) y **Type 5** (prefijos IP).
- [ ] Verificar aprendizaje por plano de control con `show nve peers`, `show nve vni` y `show l2route evpn mac all`.

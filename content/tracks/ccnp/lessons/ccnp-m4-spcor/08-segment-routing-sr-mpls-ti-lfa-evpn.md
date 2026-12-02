---
title: "Redes Modernas de Operador: Segment Routing (SR-MPLS), TI-LFA y EVPN"
order: 8
duration: 50
objectives:
  - "Comprender cómo Segment Routing elimina el protocolo LDP codificando etiquetas SID directamente en IS-IS / OSPF."
  - "Explicar cómo TI-LFA logra protección sub-50 ms independientemente de la topología física."
  - "Diferenciar EVPN-MPLS (Control Plane BGP L2VPN/IRB) frente a VPLS clásico."
examTopics: ["SPCOR-1.3", "SPCOR-4.3"]
lab: "ccnp-28-segment-routing-isis"
quiz:
  - q: "¿Qué protocolo de señalización de etiquetas queda eliminado cuando migramos un núcleo de MPLS clásico a Segment Routing (SR-MPLS) con IGP?"
    options:
      - "LDP (y RSVP-TE en muchos diseños), ya que Prefix-SID y Adjacency-SID viajan dentro de IS-IS/OSPF"
      - "BGP VPNv4"
      - "OSPF/IS-IS completo"
      - "Ethernet 802.3"
    answer: 0
    explain: "Segment Routing simplifica radicalmente el plano de control transportando los Segment Identifiers (SIDs) dentro de extensiones nativas de IS-IS u OSPF."
  - q: "¿Cuál es la diferencia entre un Prefix-SID (Node SID) y un Adjacency-SID en Segment Routing?"
    options:
      - "Prefix-SID identifica globalmente un nodo/prefijo dentro del SRGB; Adjacency-SID identifica localmente un enlace específico hacia un vecino"
      - "Prefix-SID solo funciona en Layer 2"
      - "Adjacency-SID reemplaza las direcciones MAC"
      - "Ambos significan exactamente lo mismo"
    answer: 0
    explain: "Combinando listas ordenadas de Node-SIDs y Adjacency-SIDs (Source Routing), el nodo origen dicta cualquier trayectoria Traffic Engineering sin guardar estado en routers intermedios."
  - q: "¿Qué garantiza Topology-Independent Loop-Free Alternate (TI-LFA) respecto al antiguo LFA clásico?"
    options:
      - "Provee cobertura 100% libre de bucles en < 50 ms para cualquier topología usando la ruta post-convergencia real mediante pila SR"
      - "Tarda 30 segundos en recalcular SPF"
      - "Solo protege enlaces directos punto a punto sin anillos"
      - "Necesita Spanning Tree activo en WAN"
    answer: 0
    explain: "TI-LFA calcula una pequeña lista de reparación SR que lleva el paquete directamente al espacio Q/P garantizando ruta post-convergencia en < 50 ms."
  - q: "¿Cómo aprende y distribuye direcciones MAC entre sitios Data Center la arquitectura EVPN frente al VPLS tradicional?"
    options:
      - "En el Plano de Control vía MP-BGP EVPN Route Types (eliminando gran parte del flooding desconocido en el plano de datos)"
      - "Solo mediante flooding ARP sin aprendizaje BGP"
      - "Mediante broadcasts TFTP"
      - "Usando CDP entre datacenters"
    answer: 0
    explain: "EVPN mueve el aprendizaje MAC/IP al control-plane MP-BGP habilitando Active-Active Multihoming (All-Active ESI) y menor flooding WAN."
---
## Para qué sirve este tema

Las redes **5G**, operadores Cloud y backbones modernos están reemplazando LDP/RSVP-TE y VPLS por **Segment Routing (SR-MPLS / SRv6)** y **EVPN**. La ventaja principal: **Source Routing sin estados por túnel en el core** y protección rápida **TI-LFA < 50 ms**.

## 1. De MPLS+LDP a Segment Routing (SR-MPLS)

| Concepto | MPLS Clásico | Segment Routing (SR-MPLS) |
| :--- | :--- | :--- |
| Distribución etiquetas | IGP + LDP (dos planos que sincronizar) | **Solo IGP (IS-IS/OSPF con extensiones SR)** |
| Traffic Engineering | RSVP-TE (estado en cada nodo del core) | **Lista de SIDs en el paquete** (núcleo stateless) |
| Fast Reroute | LFA (~60–80% cobertura) / RSVP FRR | **TI-LFA (100% cobertura topológica < 50 ms)** |

```cisco
router isis CORE
 net 49.0001.0000.0000.0001.00
 metric-style wide
 segment-routing mpls
 fast-reroute per-prefix level-2 all
 fast-reroute per-prefix ti-lfa level-2
!
interface Loopback0
 prefix-sid index 1
```

## 2. EVPN: Capa 2 Moderna sobre MP-BGP

A diferencia de VPLS (que depende de aprendizaje por flooding en el plano de datos y falla en multihoming Active-Active por riesgo de bucle STP), **EVPN** anuncia pares `MAC + IP` con **Route Type 2** dentro de BGP, permitiendo **All-Active Ethernet Segments** y **Anycast Gateway** en ambos datacenters.

## Errores comunes

- Configurar `segment-routing mpls` bajo IS-IS sin habilitar `metric-style wide` (los TLVs SR requieren métricas anchas).
- Repetir el mismo `prefix-sid index` en dos routers dentro del mismo rango SRGB (Segment Routing Global Block `16000–23999`).

## Checklist antes de avanzar

- [ ] Diferenciar `Node/Prefix-SID` (global SRGB) frente a `Adjacency-SID` (local).
- [ ] Explicar por qué TI-LFA supera a LFA tradicional y cómo elimina LDP del core.
- [ ] Describir la ventaja de aprendizaje MAC en plano de control de EVPN frente a VPLS.

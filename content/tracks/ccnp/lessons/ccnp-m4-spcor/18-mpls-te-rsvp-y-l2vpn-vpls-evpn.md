---
title: "Service Provider Core: MPLS TE (RSVP-TE FRR) y L2VPN (VPWS / VPLS / EVPN)"
order: 18
duration: 50
objectives:
  - "Configurar túneles MPLS Traffic Engineering sobre OSPF/IS-IS con reserva explícita RSVP y protección FRR (<50ms)."
  - "Diferenciar servicios L2VPN punto a punto (AToM/VPWS), multipunto (VPLS LDP/BGP) y Ethernet VPN moderno (EVPN)."
examTopics: ["SPCOR-1.1", "SPCOR-2.3", "SPCOR-3.1"]
lab: "ccnp-46-mpls-te-rsvp-frr"
quiz:
  - q: "¿Qué extensión necesita OSPF o IS-IS dentro del backbone para construir la TED (Traffic Engineering Database) usada por MPLS TE?"
    options:
      - "Opaque LSA Type 10 en OSPF o TLV 22/135 en IS-IS wide metrics"
      - "LSA Type 5 externo únicamente"
      - "RIPv2 split-horizon"
      - "HSRP priority tracking"
    answer: 0
    explain: "OSPF anuncia ancho de banda disponible, afinidad y métricas TE mediante Opaque LSAs Type 10 dentro del área para cálculo CSPF."
  - q: "¿Qué algoritmo calcula la ruta óptima respetando restricciones de ancho de banda y atributos en MPLS TE antes de señalizar con RSVP?"
    options:
      - "CSPF (Constrained Shortest Path First)"
      - "Dual Algorithm EIGRP"
      - "Spanning-Tree 802.1w"
      - "Bellman-Ford"
    answer: 0
    explain: "El router Head-End ejecuta CSPF sobre la TED para encontrar un camino explícito que cumpla el ancho de banda reservado por RSVP-TE."
  - q: "¿Qué diferencia fundamental distingue VPWS (AToM/xconnect) de VPLS en redes L2VPN?"
    options:
      - "VPWS emula un circuito Ethernet punto a punto entre 2 PEs; VPLS emula un switch Ethernet multipunto aprendiendo MACs"
      - "VPLS solo funciona sobre IPv6 sin etiquetas"
      - "VPWS requiere BFD L7"
      - "No existe diferencia alguna"
    answer: 0
    explain: "VPWS (Pseudowire EoMPLS) conecta dos extremos; VPLS crea una malla completa de pseudowires creando un dominio broadcast multipunto."
  - q: "¿Qué beneficio clave introduce EVPN sobre VPLS tradicional en redes Service Provider?"
    options:
      - "Control plane BGP para MAC learning, soporte Multi-Homing All-Active y mitigación eficiente de split-horizon"
      - "Eliminación de protocolos IP"
      - "Cifrado automático WEP"
      - "Solo opera en 100 Mbps"
    answer: 0
    explain: "EVPN reemplaza la inundación del plano de datos de VPLS con distribución BGP EVPN permitiendo multihoming Activo-Activo real sin STP."
---
## MPLS Traffic Engineering (RSVP-TE) y Servicios L2VPN en SPCOR

Mientras el routing IGP estándar siempre toma la ruta de menor métrica acumulando congestión en un enlace, **MPLS TE** calcula caminos con restricciones (**CSPF** sobre **TED**) y reserva ancho de banda mediante **RSVP** (`Path` / `Resv`).

```cisco
! Backbone OSPF + MPLS Traffic Engineering
mpls traffic-eng tunnels
interface GigabitEthernet0/0
 mpls traffic-eng tunnels
 ip rsvp bandwidth 100000

router ospf 1
 mpls traffic-eng area 0
 mpls traffic-eng router-id Loopback0

interface Tunnel10
 ip unnumbered Loopback0
 tunnel mode mpls traffic-eng
 tunnel destination 10.0.0.3
 tunnel mpls traffic-eng bandwidth 20000
 tunnel mpls traffic-eng path-option 1 dynamic
```

Con **Fast Reroute (FRR)**, el PLR precalcula túneles de respaldo **NHOP/NNHOP** alcanzando conmutación inferior a **50 ms** ante cortes de fibra.

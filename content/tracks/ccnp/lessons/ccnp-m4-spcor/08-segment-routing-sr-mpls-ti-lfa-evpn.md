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

En backbones MPLS clásicos, los operadores deben mantener sincronizados el IGP, **LDP** para etiquetas de transporte y **RSVP-TE** con estado por túnel en cada router del núcleo. Además, el Fast Reroute clásico (LFA) solo cubre entre el 60 % y 80 % de topologías asimétricas o en anillo. **Segment Routing (SR-MPLS)** elimina por completo LDP y el estado RSVP del núcleo codificando instrucciones (**SIDs**) en el paquete desde el origen (*Source Routing*), logra **100 % de protección en menos de 50 ms con TI-LFA** y se combina nativamente con **EVPN**.

## Fundamentos de SR-MPLS: SRGB, Prefix-SID, Adj-SID y TI-LFA

**Segment Routing** extiende directamente **IS-IS** (TLVs de métricas anchas) y **OSPFv2/v3** (Opaque LSAs) para distribuir identificadores **SID** junto con la topología de estado de enlace:
- **SRGB (Segment Routing Global Block):** bloque de etiquetas reservado de manera idéntica en todos los nodos del dominio (por defecto **`16000 – 23999`** en Cisco IOS-XE/IOS-XR).
- **Prefix-SID (Node-SID):** índice global relativo al SRGB asignado a un prefijo o Loopback (por ejemplo, `index 2` se traduce en la etiqueta `16002` en toda la red para alcanzar ese nodo por camino ECMP óptimo).
- **Adjacency-SID (Adj-SID):** etiqueta local dinámica fuera del SRGB que identifica un enlace físico específico hacia un vecino directo, permitiendo forzar saltos concretos.

Combinando una lista ordenada `[Node-SID, Adj-SID, Node-SID]` en el nodo de ingreso (**SR-TE Policy** o mediante un controlador externo **SR-PCE**), el paquete transporta su propia ruta explícita mientras los routers `P` intermedios permanecen completamente sin estado (*stateless*). Además, **TI-LFA (Topology-Independent LFA)** precalcula para cada prefijo una lista de reparación (1 o 2 SIDs que llevan el paquete al espacio P/Q libre de bucles) coincidente con la ruta **post-convergencia** real del IGP, garantizando **100 % de cobertura en menos de 50 ms** en anillos, mallas o topologías asimétricas.

| Dimensión | MPLS Clásico (LDP / RSVP-TE) | Segment Routing (SR-MPLS) |
| :--- | :--- | :--- |
| **Distribución de etiquetas** | IGP + **LDP** (condición de carrera) | **Únicamente IGP** (IS-IS / OSPF con extensiones SR) |
| **Ingeniería de tráfico** | RSVP-TE con estado en cada router `P` | **Source Routing** (pila de SIDs; núcleo sin estado) |
| **Fast Reroute** | LFA clásico (cobertura parcial) o RSVP FRR | **TI-LFA (100 % cobertura en menos de 50 ms)** |
| **Servicios L2 modernos** | VPLS (Flood-and-Learn, Activo/Pasivo) | **EVPN** (MAC por MP-BGP, **All-Active ESI**) |

## EVPN-MPLS frente a VPLS tradicional

Para servicios Ethernet multipunto sobre SR-MPLS, **EVPN (RFC 7432)** reemplaza el aprendizaje reactivo *Flood-and-Learn* de VPLS por distribución proactiva de direcciones en el plano de control **MP-BGP (`l2vpn evpn`)** mediante **Route Type 2** (anuncio de pares `MAC + IP` y Supresión ARP), **Type 1** (Ethernet Auto-Discovery para convergencia rápida), **Type 3** (Inclusive Multicast para tráfico BUM) y **Type 4** (Ethernet Segment). De este modo, un cliente conectado a dos PEs compartiendo el mismo **ESI (Ethernet Segment Identifier)** opera en modo **All-Active Multihoming** con balanceo simultáneo sin bucles STP.

## Configuración y verificación de SR-MPLS y TI-LFA en IS-IS

```text
! --- Configuracion SR-MPLS + TI-LFA sobre IS-IS en IOS-XE ---
segment-routing mpls
 global-block 16000 23999
 connected-prefix-sid-map
  address-family ipv4
   10.255.0.1/32 index 1 range 1
!
router isis CORE
 net 49.0001.0000.0000.0001.00
 is-type level-2-only
 metric-style wide
 segment-routing mpls
 fast-reroute per-prefix level-2 all
 fast-reroute ti-lfa level-2
!
interface Loopback0
 ip address 10.255.0.1 255.255.255.255
 ip router isis CORE
!
interface GigabitEthernet0/0
 ip address 10.0.12.1 255.255.255.252
 ip router isis CORE
 isis network point-to-point
```

Auditoría del bloque SRGB, etiquetas asignadas por IS-IS y rutas backup TI-LFA instaladas en CEF:

```text
PE1# show segment-routing mpls state
PE1# show segment-routing mpls lb
PE1# show isis segment-routing prefix-sid-map
PE1# show ip cef 10.255.0.3/32 detail
```

## TI-LFA (P-Space, Q-Space) y Políticas SR-TE / SR-PCE

Para entender por qué **TI-LFA** logra cobertura del **100 %** donde el LFA clásico falla, conviene revisar su cálculo geométrico sobre la topología post-convergencia del enlace protegido:
- **P-Space:** Conjunto de nodos alcanzables desde el router protector (**PLR**) *sin* atravesar el enlace o nodo fallido.
- **Q-Space:** Conjunto de nodos desde los cuales se puede alcanzar el destino *sin* atravesar el elemento fallido.
- Si P-Space y Q-Space no se solapan directamente (algo habitual en anillos SP), TI-LFA calcula el túnel de reparación más corto hacia el **nodo PQ** insertando en el paquete una breve lista de **1 o 2 etiquetas SID de reparación (`[Node-SID(P), Adj-SID(P->Q)]`)**, garantizando que la ruta de backup coincida exactamente con la ruta que calculará el IGP tras converger (evitando micro-bucles y congestiones inesperadas).

### Segment Routing Traffic Engineering (SR-TE) y Controlador SR-PCE
Mediante **SR-TE**, el router de ingreso (*Head-End*) impone una lista ordenada de SIDs (**Segment List**) optimizada por latencia mínima (*IGP vs TE vs Delay metric*) o caminos disjuntos entre nodos. En redes multi-área o multi-dominio, un controlador externo **SR-PCE (*Path Computation Element*)** recibe la topología completa vía **BGP-LS (*BGP Link-State*)** y programa políticas SR-TE dinámicas por **PCEP (*TCP 4189*)** o **BGP SR-TE** (**ODN — On-Demand Next-Hop** según Color Extended Community).

## Errores comunes

- Activar `segment-routing mpls` bajo `router isis` olvidando `metric-style wide`: las métricas estrechas heredadas no soportan los sub-TLVs de Prefix-SID ni Adjacency-SID.
- Repetir un mismo `prefix-sid index` en dos routers distintos o definir rangos `SRGB` inconsistentes entre nodos, provocando colisiones de etiquetas.
- Omitir `isis network point-to-point` en enlaces Ethernet P2P entre P y PE: la elección innecesaria de DIS complica los Adj-SIDs y ralentiza la convergencia.
- Configurar **EVPN All-Active** en dos PEs hacia un mismo CE usando distinto **ESI**, rompiendo el balanceo y la supresión de bucles Split-Horizon.

## Checklist antes de avanzar

- [ ] Calcular la etiqueta MPLS real desde `SRGB + Prefix-SID Index` y distinguir **Node-SID** de **Adjacency-SID**.
- [ ] Explicar cómo **SR-MPLS** elimina **LDP** y mantiene sin estado (*stateless*) el núcleo en Traffic Engineering.
- [ ] Describir por qué **TI-LFA** garantiza 100 % de cobertura libre de bucles en menos de 50 ms.
- [ ] Comparar **EVPN** (MAC por MP-BGP, All-Active ESI) frente a **VPLS** (Flood-and-Learn en plano de datos).

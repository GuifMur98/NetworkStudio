---
title: "CCNP 01 · Routing Avanzado: BGP Path Selection, OSPF/EIGRP/IS-IS y Redistribución"
order: 30
category: "Cisco CCNP"
description: "Manual avanzado de ingeniería de routing CCNP (ENCOR/ENARSI): algoritmo BGP Best-Path de 13 pasos, Route Reflectors, OSPF multiárea y NSSA, EIGRP Named Mode, IS-IS, BFD y redistribución mutua anti-bucle con route-maps y tags."
readTimeMinutes: 50
---

# Manual de Ingeniería CCNP: Routing Avanzado, BGP Path Selection e IGP Tuning

## 1. Propósito Operativo y Alcance en Redes Enterprise y Core

Cuando una red supera la escala de una sucursal simple y evoluciona hacia múltiples centros de datos, interconexiones WAN redundantes y salidas duales a Internet (*dual-homed eBGP*), los mecanismos automáticos por defecto de los protocolos de enrutamiento dejan de ser suficientes. Un cambio de enlace puede disparar rutas subóptimas a través de enlaces WAN saturados, generar bucles transitorios o permanentes entre dominios IGP distintos, o provocar caídas de tráfico durante varios segundos mientras expiran temporizadores heredados.

El dominio del routing a nivel **CCNP Enterprise (350-401 ENCOR y 300-410 ENARSI)** exige pasar de la configuración básica de conectividad hacia el **control determinístico del plano de control y del plano de datos**. Esto implica comprender con precisión quirúrgica cómo evalúa **BGP** sus atributos de ruta, cómo comprimen la base topológica **OSPF**, **EIGRP Named Mode** e **IS-IS**, cómo acelerar la detección de fallos por debajo de `50 ms` mediante **BFD**, y cómo blindar fronteras de **redistribución multipunto** para eliminar cualquier posibilidad de realimentación (*route feedback*).

---

## 2. Arquitectura Integral de Decisión y Control de Rutas

La arquitectura de enrutamiento avanzado se sustenta en tres pilares coordinados: la selección determinística de caminos externos mediante BGP, la convergencia rápida y jerárquica de los IGPs internos, y las fronteras de redistribución protegidas por etiquetas (*Route Tagging*) y ajuste de Distancia Administrativa.

![Ingeniería de Routing CCNP: BGP Path Selection, IGP Tuning y Redistribución Segura](/illustrations/manuals/ccnp-01-routing-avanzado-bgp-ospf-isis-redistribucion.svg)

En el diagrama superior se observa el flujo completo de ingeniería:
1. **Bloque BGP Best-Path & Scalability:** Los bordes reciben múltiples prefijos de proveedores y pares internos. Antes de instalar cualquier prefijo en la **RIB (*Routing Information Base*)**, el proceso BGP ejecuta un árbol de desempate estricto de 13 pasos tras verificar que el `NEXT_HOP` sea alcanzable. Para escalar sin crear una malla completa `O(n^2)` en iBGP, se despliegan **Route Reflectors (RR)** junto con **Communities** para propagar políticas entre PoPs.
2. **Bloque IGPs CCNP (OSPF / EIGRP / IS-IS):** El transporte interno se fragmenta mediante áreas especiales en OSPF (*Stub*, *Totally Stub*, *NSSA*), modos jerárquicos `L1/L2` en IS-IS o dominios *Stub* y métricas extendidas de 64 bits en EIGRP Named Mode. **BFD** opera desacoplado del IGP en hardware o plano de reenvío para notificar caídas de enlace en milisegundos.
3. **Bloque Redistribución Anti-Bucle:** Cada punto donde dos protocolos intercambian rutas representa un riesgo de bucle debido a diferencias en la **Distancia Administrativa (AD)** (por ejemplo, EIGRP interno `90` frente a OSPF `110` o EIGRP externo `170`). Los controles obligatorios combinan `route-map` con `tag`, `ip prefix-list`, ajuste selectivo de `distance` y métricas semilla (*seed metrics*) explícitas.

---

## 3. Deep-Dive Técnico: BGP Path Selection, Escalabilidad iBGP y Manipulación

### Algoritmo BGP Best-Path (Los 13 Pasos Críticos)

A diferencia de los protocolos IGP, BGP es un protocolo *Path-Vector* orientado a políticas comerciales y de ingeniería de tráfico. Antes de comparar cualquier atributo, BGP aplica el **Paso 0 (Prerrequisito de Validez)**: descarta cualquier ruta cuyo atributo `NEXT_HOP` sea inalcanzable en la tabla de enrutamiento local o cuyo `AS_PATH` contenga el propio número de Sistema Autónomo (prevención de bucles eBGP). Si sobreviven múltiples caminos candidatos para un mismo prefijo, Cisco IOS/IOS-XE evalúa secuencialmente los criterios hasta encontrar un ganador único (a menos que esté habilitado `maximum-paths` para multipath BGP):

| Orden | Criterio / Atributo BGP | Alcance | Regla de Desempate y Mecanismo Operativo |
| :--- | :--- | :--- | :--- |
| **1** | **Weight** | Local al router | **Mayor gana.** Propietario de Cisco (defecto `32768` local, `0` aprendido). Nunca se propaga en actualizaciones BGP. |
| **2** | **LOCAL_PREF** | Todo el AS (iBGP) | **Mayor gana.** Defecto `100`. Define el punto de salida preferido hacia un prefijo externo en todo el Sistema Autónomo. |
| **3** | **Locally Originated** | Local al router | Prefiere rutas originadas localmente vía `network`, `aggregate-address` o `redistribute` (next-hop `0.0.0.0`). |
| **4** | **AS_PATH** | Global | **Más corto gana.** Se manipula agregando el propio ASN múltiples veces (*AS-Path Prepending*) en dirección saliente. |
| **5** | **ORIGIN** | Global | Orden de preferencia: **IGP (`i`) < EGP (`e`) < Incomplete (`?`)**. (`network` genera `i`; `redistribute` genera `?`). |
| **6** | **MED (Multi-Exit Discriminator)** | Entre dos AS vecinos | **Menor gana.** Defecto `0`. Indica a un AS vecino qué enlace de entrada usar. Solo se compara si las rutas provienen del **mismo AS vecino** (salvo `bgp always-compare-med`). |
| **7** | **eBGP sobre iBGP** | Todo el AS | Prefiere rutas aprendidas por eBGP (AD `20`) antes que por iBGP (AD `200`). Permite salida por el borde más cercano (*hot-potato routing*). |
| **8** | **IGP Metric al Next-Hop** | Local al router | **Menor métrica IGP gana.** Mide el costo interno OSPF/IS-IS/EIGRP para alcanzar la IP del `NEXT_HOP` BGP. |
| **9** | **Multipath (si habilitado)** | Local al router | Si `maximum-paths` está configurado y los pasos 1–8 empataron (mismo AS vecino o `as-path multipath-relax`), instala hasta `N` rutas en RIB/CEF. |
| **10** | **Ruta eBGP más antigua** | Local al router | Para evitar oscilaciones (*route flapping*), prefiere el camino eBGP establecido primero (desactivado si `bgp bestpath compare-routerid`). |
| **11** | **Router-ID más bajo** | Todo el AS | Si el camino fue reflejado, evalúa el `ORIGINATOR_ID` en lugar del Router-ID del vecino directo. |
| **12** | **Cluster-List más corta** | Todo el AS | Aplica cuando existen **Route Reflectors**. Prefiere el camino que haya atravesado menos saltos de reflexión. |
| **13** | **Neighbor IP más baja** | Local al router | Desempate final determinístico basado en la dirección IP de la sesión TCP del par BGP. |

Un detalle crítico en producción es el orden de llegada cuando se compara MED. Por defecto, IOS compara rutas por pares en orden cronológico de recepción, lo que puede producir resultados no determinísticos si un tercer AS intermedio cambia el orden. Habilitar **`bgp deterministic-med`** agrupa primero las rutas por AS vecino antes de comparar MED, garantizando consistencia entre todos los routers del núcleo.

### Escalabilidad iBGP, Route Reflectors y Comunidades

La regla de *split-horizon* de iBGP prohíbe reanunciar prefijos aprendidos de un vecino iBGP hacia otro vecino iBGP. Sin jerarquía, `N` routers requieren `N * (N - 1) / 2` sesiones TCP. Un **Route Reflector (RR)** rompe esta restricción siguiendo tres reglas simples:
- Rutas aprendidas de un **no-cliente iBGP** se reflejan únicamente hacia **clientes**.
- Rutas aprendidas de un **cliente** se reflejan hacia **clientes, no-clientes y pares eBGP**.
- Rutas aprendidas de un **eBGP** se reflejan hacia todos los vecinos iBGP (clientes y no-clientes).

Para evitar bucles en topologías con múltiples Route Reflectors redundantes, el RR añade dos atributos opcionales no transitivos: **`ORIGINATOR_ID`** (el BGP RID del router que inyectó originalmente el prefijo en el AS; si un router ve su propio RID aquí, descarta la ruta) y **`CLUSTER_LIST`** (lista de Cluster-IDs atravesados; si el RR detecta su propio `Cluster-ID`, descarta la ruta). Además, los routers de borde (*ASBR*) deben configurar **`next-hop-self`** (y `next-hop-self all` en entornos especiales) frente a los RR para no depender de anunciar subredes `/30` externas hacia el IGP, manteniendo así el IGP libre de rutas externas.

Las **BGP Communities** (estándar `AA:NN` de 32 bits y *Large Communities* `ASN:Func:Data` de 96 bits para ASNs de 4 bytes) permiten etiquetar prefijos en el punto de entrada y aplicar políticas uniformes en todo el backbone sin mantener listas de prefijos duplicadas. Las comunidades bien conocidas incluyen `no-export` (no anunciar fuera del AS o confederación), `no-advertise` (no anunciar a ningún par) y `local-as` (no salir del sub-AS). Finalmente, el uso de **`neighbor X ttl-security hops N` (GTSM, RFC 5082)** protege las sesiones eBGP directamente conectadas frente a ataques remotos de inyección TCP exigiendo un TTL entrante igual a `255 - N` (`254` para vecinos directos), algo imposible de falsificar desde Internet.

---

## 4. IGPs a Escala CCNP: OSPF Multiárea, EIGRP Named Mode e IS-IS

El diseño del IGP determina la velocidad de convergencia del `NEXT_HOP` BGP y del tráfico interno del campus o núcleo.

| Característica Técnica | OSPFv2 / OSPFv3 | EIGRP Named Mode | IS-IS (Integrated) |
| :--- | :--- | :--- | :--- |
| **Algoritmo / Base** | Link-State (Dijkstra SPF) | Advanced Distance Vector (DUAL) | Link-State (Dijkstra SPF) |
| **Encapsulación** | IP Protocol `89` | IP Protocol `88` | **Capa 2 directa (ISO CLNS)** sobre Ethernet, sin IP |
| **Métrica y Escala** | Costo `1–65535` (basado en ancho de banda de referencia) | **Wide Metrics 64 bits** (soporta interfaces de `100 Gbps+` sin saturar) | Métrica por enlace `10` por defecto; `metric-style wide` (`24 bits`) |
| **Jerarquía / Áreas** | Área `0` obligatoria; Stub, Totally Stub, NSSA, Totally NSSA | Planos con `summary-address` y `eigrp stub` para limitar *Queries* | Niveles `L1` (intra-área), `L2` (backbone) y `L1/L2` en frontera |
| **Elección en Broadcast** | **DR y BDR** (no preemptivos; prioridad + RID) | No aplica (usa multicast `224.0.0.10` / `FF02::A`) | **DIS únicamente** (sin backup, **preemptivo**) |
| **Uso Típico CCNP/SP** | Campus empresarial multi-vendor y underlay DC/WAN | Campus Cisco homogéneos, DMVPN y sucursales | **Backbone Service Provider**, MPLS/SR y SD-Access Underlay |

### OSPF: Control de LSAs, Áreas Especiales y Virtual/Sham Links

En redes OSPF de gran tamaño, propagar miles de rutas externas (**LSA Tipo 5** y **Tipo 4 ASBR Summary**) o resúmenes inter-área (**LSA Tipo 3**) hacia sucursales pequeñas consume CPU y memoria innecesariamente. Los ABR permiten filtrar esta inundación mediante áreas especiales:
- **Stub Area:** Bloquea LSA Tipo 4 y 5; el ABR inyecta una ruta por defecto LSA Tipo 3 (`0.0.0.0/0`). No admite ASBRs internos.
- **Totally Stubby Area (`area X stub no-summary`):** Bloquea también los LSA Tipo 3 inter-área, dejando únicamente rutas intra-área (Tipo 1/2) y la ruta por defecto del ABR.
- **NSSA (*Not-So-Stubby Area*):** Permite que un router dentro del área actúe como ASBR redistribuyendo rutas externas en forma de **LSA Tipo 7**. El ABR con mayor Router-ID traduce automáticamente el LSA Tipo 7 a LSA Tipo 5 al pasarlo hacia el Área `0` (salvo que se suprima con `no-redistribution` o flags `P-bit`).
- **Totally NSSA (`area X nssa no-summary`):** Combina NSSA con bloqueo de LSA Tipo 3.

### EIGRP Named Mode: Wide Metrics, SIA y Variance

El modo clásico de EIGRP utilizaba métricas de 32 bits que no diferenciaban enlaces de `10 Gbps` de enlaces de `100 Gbps` (ambos colapsaban a métrica mínima). **EIGRP Named Mode** (`router eigrp CORP`) unifica IPv4 e IPv6 bajo `address-family` e introduce **64-bit Wide Metrics** con escalado `65536` para soportar hasta interfaces Terabit. Además, protege la estabilidad mediante:
- **Feasibility Condition (FC):** Una ruta de respaldo (*Feasible Successor*) solo es válida y libre de bucles si su **Reported Distance (RD)** es estrictamente menor que la **Feasible Distance (FD)** actual del *Successor*. Esto permite failover instantáneo sin enviar paquetes *Query*.
- **Prevención de SIA (*Stuck in Active*):** Cuando no existe *Feasible Successor*, EIGRP envía *Queries* a los vecinos. Si un vecino no responde antes de `90 segundos` (`active-time`), EIGRP envía un **SIA-Query** a mitad del temporizador (`90s` en el temporizador de `180s` por defecto) para distinguir si el vecino sigue vivo esperando otra respuesta o si murió. Limitar el dominio de *Queries* con **`eigrp stub connected summary`** en sucursales es obligatorio en producción.
- **Unequal-Cost Load Balancing:** El comando `variance <M>` permite balancear tráfico en proporción de ancho de banda sobre *Feasible Successors* cuya métrica sea menor o igual a `M * FD`.

### IS-IS y BFD Sub-50 ms

IS-IS transporta su información mediante **LSPs (*Link State Packets*)** codificados en **TLVs (*Type-Length-Value*)**, operando directamente sobre Capa 2 (`SAP 0xFE`). Esto lo hace inmune a ataques de suplantación IP desde fuera del enlace y sumamente extensible para **IPv6**, **MPLS TE** y **Segment Routing** sin cambiar la estructura base del protocolo. Cada router posee una dirección **NET (*Network Entity Title*)**, por ejemplo `49.0001.1921.6800.1001.00`, donde `49.0001` identifica el área, `1921.6800.1001` el System ID único de 6 bytes (derivado habitualmente de la `Loopback0`) y `00` el selector NSEL. A diferencia de OSPF, si un enlace Ethernet de 100 Gbps se conecta mediante switches intermedios, **BFD (*Bidirectional Forwarding Detection*, RFC 5880)** envía tramas ligeras cada `15–50 ms` con multiplicador `3` para detectar caídas silenciosas de transporte óptico y notificar simultáneamente a OSPF, EIGRP, IS-IS y BGP en menos de `150 ms`.

---

## 5. Redistribución Mutua Anti-Bucle y Manipulación de Tráfico

La redistribución en **un solo punto** es inherentemente libre de bucles. Sin embargo, los diseños empresariales exigen redundancia mediante **redistribución mutua en dos o más ASBRs** (por ejemplo, entre un core OSPF y una red de campus/WAN EIGRP).

El bucle ocurre por **inversión de Distancia Administrativa (AD)**:
1. Suponga una subred `10.50.0.0/24` originada en **EIGRP** (AD interna `90`).
2. `ASBR-1` redistribuye `10.50.0.0/24` hacia **OSPF**, donde ingresa como ruta externa tipo E2 (`AD 110`).
3. `ASBR-2` recibe `10.50.0.0/24` vía OSPF (`AD 110`) y vía EIGRP (`AD 90`), por lo que elige EIGRP. Sin embargo, para rutas originadas como **EIGRP Externas (`D EX`, AD `170`)**, `ASBR-2` verá la copia proveniente de OSPF (`AD 110 < 170`) como mejor camino.
4. `ASBR-2` instala la ruta OSPF en su RIB y la re-redistribuye de vuelta hacia EIGRP como una ruta externa nueva con un siguiente salto apuntando a OSPF, creando un bucle de enrutamiento o enrutamiento subóptimo severo.

### Los 4 Controles Obligatorios en Redistribución Multipunto

1. **Route-Maps con Route Tagging (`set tag` / `match tag`):** Toda ruta inyectada desde EIGRP hacia OSPF se marca con un tag distintivo (ej. `tag 90`). En ambos ASBRs, cualquier ruta que entre en la redistribución inversa (OSPF hacia EIGRP) con `tag 90` se bloquea explícitamente mediante `deny`.
2. **Prefix-Lists Granulares:** Nunca redistribuir `any` sin control; restringir prefijos con `ip prefix-list` para evitar que rutas de gestión o tránsitos de borde contaminen el dominio vecino.
3. **Ajuste Selectivo de Distancia Administrativa (`distance`):** Para prefijos específicos o rutas externas (`distance ospf external 175` o `distance 175 <src> <wildcard> <acl>`), elevar la AD del protocolo externo por encima de `170` garantiza que la ruta nativa siempre gane frente a la copia redistribuida.
4. **Métrica Semilla (*Seed Metric*) Explícita:** OSPF redistribuye con costo `20` (E2) por defecto, pero EIGRP y BGP no redistribuyen rutas IGP sin una métrica explícita (`default-metric` o `metric` en la sentencia `redistribute`, excepto rutas conectadas/estáticas en ciertos casos).

Cuando la manipulación de métricas no basta (por ejemplo, enviar únicamente tráfico HTTP/S de una VLAN hacia un firewall de inspección mientras el resto del tráfico sigue la tabla RIB normal), se emplea **PBR (*Policy-Based Routing*)** combinado con **`track` e `IP SLA`** para retirar dinámicamente la política si el siguiente salto deja de responder a sondas ICMP/TCP.

---

## 6. Configuración Completa y Salidas de Verificación (Cisco IOS-XE)

### Bloque 1: BGP Path Selection, Route Reflector, Communities y GTSM

```cisco
! === ASBR-1 (Borde eBGP con ISP Primario y Secundario + Cliente iBGP hacia RR) ===
ip bgp-community new-format

ip prefix-list PL-CORP-OUT seq 10 permit 198.51.100.0/22 le 24
ip prefix-list PL-PARTNER-IN seq 10 permit 203.0.113.0/24

route-map RM-ISP1-IN permit 10
 description Preferir ISP1 en todo el AS mediante Local-Pref 200 y marcar Community
 set local-preference 200
 set community 65001:100 additive

route-map RM-ISP1-OUT permit 10
 match ip address prefix-list PL-CORP-OUT
 set community none

route-map RM-ISP2-OUT permit 10
 match ip address prefix-list PL-CORP-OUT
 description Penalizar ruta por ISP2 agregando AS-Path Prepend 2 veces
 set as-path prepend 65001 65001

router bgp 65001
 bgp router-id 10.255.0.1
 bgp log-neighbor-changes
 bgp deterministic-med
 bgp graceful-restart
 !
 ! Vecino eBGP ISP1 protegido con GTSM (ttl-security) y BFD
 neighbor 192.0.2.1 remote-as 174
 neighbor 192.0.2.1 description ISP-PRIMARIO
 neighbor 192.0.2.1 ttl-security hops 1
 neighbor 192.0.2.1 fall-over bfd
 neighbor 192.0.2.1 password 7 0822455D0A16
 !
 ! Vecino eBGP ISP2
 neighbor 192.0.2.5 remote-as 3356
 neighbor 192.0.2.5 description ISP-BACKUP
 neighbor 192.0.2.5 ttl-security hops 1
 neighbor 192.0.2.5 fall-over bfd
 !
 ! Sesion iBGP hacia Route Reflector Core
 neighbor 10.255.0.10 remote-as 65001
 neighbor 10.255.0.10 update-source Loopback0
 !
 address-family ipv4
  network 198.51.100.0 mask 255.255.252.0
  neighbor 192.0.2.1 activate
  neighbor 192.0.2.1 route-map RM-ISP1-IN in
  neighbor 192.0.2.1 route-map RM-ISP1-OUT out
  neighbor 192.0.2.5 activate
  neighbor 192.0.2.5 route-map RM-ISP2-OUT out
  neighbor 10.255.0.10 activate
  neighbor 10.255.0.10 next-hop-self
  neighbor 10.255.0.10 send-community both
  maximum-paths 2
 exit-address-family
```

Configuración del **Route Reflector (`RR-CORE-1`)** y verificación del plano de control BGP:

```cisco
! === RR-CORE-1: Route Reflector con Peer-Group ===
router bgp 65001
 bgp router-id 10.255.0.10
 bgp cluster-id 10.255.255.1
 bgp deterministic-med
 neighbor PG-CLIENTS peer-group
 neighbor PG-CLIENTS remote-as 65001
 neighbor PG-CLIENTS update-source Loopback0
 neighbor PG-CLIENTS fall-over bfd
 neighbor 10.255.0.1 peer-group PG-CLIENTS
 neighbor 10.255.0.2 peer-group PG-CLIENTS
 neighbor 10.255.0.3 peer-group PG-CLIENTS
 !
 address-family ipv4
  neighbor PG-CLIENTS route-reflector-client
  neighbor PG-CLIENTS send-community both
 exit-address-family
```

```text
RR-CORE-1# show bgp ipv4 unicast 8.8.8.0/24
BGP routing table entry for 8.8.8.0/24, version 412
Paths: (2 available, best #1, table default)
  Advertised to update-groups:
     1
  Refresh Epoch 2
  174 15169, (Received from a RR-client)
    10.255.0.1 (metric 12) from 10.255.0.1 (10.255.0.1)
      Origin IGP, metric 0, localpref 200, valid, internal, best
      Community: 65001:100
      rx pathid: 0, tx pathid: 0x0
  3356 15169, (Received from a RR-client)
    10.255.0.2 (metric 22) from 10.255.0.2 (10.255.0.2)
      Origin IGP, metric 0, localpref 100, valid, internal
      rx pathid: 0, tx pathid: 0x0
```

### Bloque 2: IGP Tuning (OSPF NSSA + EIGRP Named Mode + IS-IS + BFD)

```cisco
! === Configuracion de Interfaz con BFD agresivo (50ms x 3 = 150ms failover) ===
interface TenGigabitEthernet0/0/1
 description ENLACE-CORE-TRUNK
 ip address 10.10.1.1 255.255.255.252
 ip ospf network point-to-point
 ip ospf cost 10
 bfd interval 50 min_rx 50 multiplier 3
!
! === OSPF Multiarea con Reference Bandwidth 100Gbps y Totally NSSA ===
router ospf 1
 router-id 10.255.0.1
 auto-cost reference-bandwidth 100000
 passive-interface default
 no passive-interface TenGigabitEthernet0/0/1
 bfd all-interfaces
 area 10 nssa no-summary
!
! === EIGRP Named Mode con 64-bit Wide Metrics, Stub y Variance ===
router eigrp CORP_CORE
 !
 address-family ipv4 unicast autonomous-system 100
  af-interface default
   passive-interface
  exit-af-interface
  af-interface TenGigabitEthernet0/0/2
   no passive-interface
   bfd
  exit-af-interface
  topology base
   metric weights 0 1 0 1 0 0 0
   variance 2
   maximum-paths 4
  exit-af-topology
  network 10.20.0.0 0.0.255.255
  eigrp router-id 10.255.0.1
 exit-address-family
!
! === IS-IS Multi-Nivel con Wide Metrics y BFD ===
router isis SP_UNDERLAY
 net 49.0001.0102.5500.0001.00
 is-type level-2-only
 metric-style wide
 log-adjacency-changes
 bfd all-interfaces
 passive-interface Loopback0
```

### Bloque 3: Redistribución Mutua Segura con Route-Maps, Tags y Distance

```cisco
! === ASBR-1 y ASBR-2 (Misma politica simetrica en ambos bordes) ===
ip prefix-list PL-EIGRP-INTERNAL seq 10 permit 10.20.0.0/16 le 24
ip prefix-list PL-OSPF-CORE seq 10 permit 10.10.0.0/16 le 24

! Bloquear feedback: si la ruta ya viene de OSPF (tag 110), no reinyectar a OSPF
route-map RM-EIGRP-TO-OSPF deny 10
 match tag 110
route-map RM-EIGRP-TO-OSPF permit 20
 match ip address prefix-list PL-EIGRP-INTERNAL
 set tag 90
 set metric-type type-1

! Bloquear feedback: si la ruta ya viene de EIGRP (tag 90), no reinyectar a EIGRP
route-map RM-OSPF-TO-EIGRP deny 10
 match tag 90
route-map RM-OSPF-TO-EIGRP permit 20
 match ip address prefix-list PL-OSPF-CORE
 set tag 110

router ospf 1
 redistribute eigrp 100 subnets route-map RM-EIGRP-TO-OSPF
 ! Asegurar que rutas externas OSPF tengan AD 175 (> 170 de EIGRP externo)
 distance ospf external 175

router eigrp CORP_CORE
 address-family ipv4 unicast autonomous-system 100
  topology base
   redistribute ospf 1 metric 1000000 10 255 1 1500 route-map RM-OSPF-TO-EIGRP
  exit-af-topology
 exit-address-family
```

Verificación en tabla de enrutamiento y detalle de etiquetas:

```text
ASBR-2# show ip route 10.20.50.0
Routing entry for 10.20.50.0/24
  Known via "eigrp 100", distance 90, metric 28160, type internal
  Redistributing via eigrp 100, ospf 1
  Last update from 10.20.1.2 on TenGigabitEthernet0/0/2, 00:04:12 ago
  Routing Descriptor Blocks:
  * 10.20.1.2, from 10.20.1.2, 00:04:12 ago, via TenGigabitEthernet0/0/2
      Route metric is 28160, traffic share count is 1

ASBR-2# show ip bgp ipv4 unicast summary | include 10.255.0.10
10.255.0.10     4        65001    1842    1839      412    0    0 04:18:55       48

ASBR-2# show bfd neighbors
IPv4 Sessions
NeighAddr                              LD/RD         RH/RS     State     Int
10.10.1.2                              4097/4098     Up        Up        Te0/0/1
10.20.1.2                              4099/4100     Up        Up        Te0/0/2
```

---

## 7. Escenario Práctico Resuelto: Migración Dual-Homed y Fusión IGP sin Bucle

**Contexto:** Una empresa financiera opera un Data Center principal en OSPF Área `0` (`10.10.0.0/16`) y absorbe una red regional basada en EIGRP Named Mode AS `100` (`10.20.0.0/16`) que además posee rutas externas estáticas redistribuidas (`D EX`, `172.16.40.0/24`). Ambos dominios se interconectan mediante **dos firewalls/routers de frontera redundantes (`ASBR-1` y `ASBR-2`)**, mientras `ASBR-1` mantiene un enlace eBGP hacia el ISP principal (`AS 174`) y `ASBR-2` hacia un ISP secundario (`AS 3356`).

**Síntomas antes de aplicar la ingeniería CCNP:**
1. Al activar redistribución simple en ambos ASBRs, el tráfico hacia `172.16.40.0/24` (que vivía detrás de EIGRP) comienza a oscilar y entrar en bucle entre `ASBR-1` y `ASBR-2` cada 10 segundos.
2. El tráfico saliente hacia Internet desde el Data Center OSPF sale por `ASBR-2` (ISP secundario de menor ancho de banda) en lugar de `ASBR-1`, porque el proveedor secundario tiene un `AS_PATH` más corto hacia ciertos prefijos CDN.

**Resolución Paso a Paso:**
1. **Diagnóstico del Bucle de Redistribución:** `172.16.40.0/24` es una ruta externa en EIGRP (`AD 170`). Cuando `ASBR-1` la redistribuye hacia OSPF, `ASBR-2` la recibe por OSPF con `AD 110`. Como `110 < 170`, `ASBR-2` reemplaza su ruta EIGRP legítima por la ruta OSPF, y luego la vuelve a redistribuir hacia EIGRP con mejor métrica semilla, engañando a `ASBR-1`.
2. **Mitigación IGP Anti-Bucle:** Se despliegan las `route-map` bidireccionales con `tag 90` y `tag 110` en ambos ASBRs junto con `distance ospf external 175`. Inmediatamente `ASBR-2` conserva la ruta nativa `D EX` (`170 < 175`) y rechaza reinyectar cualquier prefijo etiquetado con `tag 90` de regreso a EIGRP.
3. **Resolución del Camino Saliente BGP:** En `ASBR-1`, el `route-map RM-ISP1-IN` fija `local-preference 200` (sobre el valor por defecto `100` de `ASBR-2`). Dado que **Paso 2 (`LOCAL_PREF`)** evalúa antes que **Paso 4 (`AS_PATH`)**, todos los routers iBGP internos en ambos bordes y en el Route Reflector conmutan de manera determinística su salida hacia `ASBR-1`, sin importar la longitud del `AS_PATH` del ISP secundario.
4. **Control de Retorno (Inbound Traffic Engineering):** Como el `AS_PATH` del ISP2 era naturalmente atractivo desde Internet, `ASBR-2` aplica `set as-path prepend 65001 65001` en `RM-ISP2-OUT` únicamente para el bloque `/22` corporativo, forzando que la mayoría de los sistemas autónomos en Internet prefieran el retorno vía `ASBR-1`, mientras `ASBR-2` permanece como respaldo activo ante caída de BFD/eBGP.

---

## 8. Errores Comunes y Troubleshooting en Producción

1. **Olvidar `next-hop-self` en bordes hacia Route Reflectors:** Los clientes iBGP reciben los prefijos BGP, pero aparecen como `inaccessible` en `show bgp` porque la IP del `NEXT_HOP` pertenece a la subred `/30` del enlace eBGP con el ISP, la cual no está anunciada en el IGP interno. **Solución:** Configurar `neighbor <RR> next-hop-self` en todos los ASBRs y verificar la alcanzabilidad con `show ip cef <next-hop>`.
2. **Pérdida de conectividad iBGP tras habilitar `bgp cluster-id` incorrecto o cambiar `update-source`:** Si un vecino iBGP usa la IP de interfaz física en lugar de `Loopback0`, cuando la interfaz cae por un segundo la sesión BGP muere aunque exista un camino IGP alterno. **Solución:** Configurar siempre `update-source Loopback0` y asegurar que la `/32` de cada `Loopback0` tenga ruta IGP estable.
3. **Asimetría de MTU en adyacencias OSPF/IS-IS:** Un enlace reporta interfaz `up/up` pero OSPF queda atascado en estado **`EXSTART/EXCHANGE`** y finalmente cae. Se debe a un desacuerdo de MTU en paquetes *Database Description (DBD)* (frecuente sobre túneles GRE/IPsec o trunks QinQ). **Solución:** Igualar MTU física (`mtu 1500` / `9000`) o verificar con `ping <vecino> size 1500 df-bit`. Usar `ip ospf mtu-ignore` solo como medida temporal de emergencia.
4. **Inconsistencia de `metric-style` en IS-IS:** Si un router usa `metric-style narrow` (antiguo, máximo costo `63`) y su vecino usa `metric-style wide`, establecen adyacencia pero **no intercambian rutas correctamente** al ignorar los TLVs `135` vs `128`. **Solución:** Estandarizar `metric-style wide` en todos los routers del área.
5. **Olvidar `subnets` en `redistribute ...` de OSPF:** Sin la palabra clave `subnets` en IOS clásico/IOS-XE, OSPF únicamente redistribuye redes *classful* (`/8`, `/16`, `/24` exactas) y descarta silenciosamente todas las subredes VLSM como `/26` o `/30`.
6. **Bloqueo de tráfico por PBR sin `track`:** Una regla `set ip next-hop` en PBR fuerza tráfico incluso si el firewall o enlace destino está caído, creando un agujero negro (*blackhole*). **Solución:** Utilizar siempre `set ip next-hop verify-availability <IP> 10 track <ID>` vinculado a un `ip sla`.

---

## 9. Checklist de Dominio y Verificación Rápida

- [ ] **Paso 0 a 13 BGP:** Puedes trazar por qué una ruta ganó sobre otra inspeccionando `show bgp ipv4 unicast <prefijo>` (Weight → Local-Pref → Local → AS-Path → Origin → MED → eBGP/iBGP → IGP Metric).
- [ ] **Determinismo MED y Multipath:** `bgp deterministic-med` está habilitado en todos los routers BGP del AS, y `maximum-paths` está calibrado si existe ECMP.
- [ ] **Seguridad y Estabilidad BGP:** Los enlaces eBGP directos usan `ttl-security hops 1`, autenticación MD5/TCP-AO, `prefix-limit` máximo y `fall-over bfd`.
- [ ] **Diseño IGP Jerárquico:** OSPF utiliza áreas `stub`/`nssa` con `auto-cost reference-bandwidth 100000`, EIGRP Named Mode opera con Wide Metrics y `eigrp stub` en bordes, e IS-IS opera con `metric-style wide`.
- [ ] **Fronteras de Redistribución Blindadas:** Toda redistribución mutua implementa `route-map` con `set tag` / `match tag`, `ip prefix-list` explícitas, métricas semilla definidas y ajuste de `distance` para prevenir bucles por inversión de AD.
- [ ] **Validación en Vivo:** Verificado que `show bfd neighbors` muestra estado `Up`, `show ip bgp summary` no presenta `State/PfxRcd` en `Idle`/`Active`, y `traceroute` confirma simetría de ida y retorno conforme a las políticas de `Local-Pref` y `AS-Path Prepend`.

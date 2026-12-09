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
## Para qué sirve este tema

Los protocolos IGP estándar (OSPF e IS-IS) y LDP encaminan siempre por la ruta de menor métrica acumulativa, saturando ciertos enlaces mientras otros paralelos permanecen ociosos. **MPLS Traffic Engineering (RSVP-TE)** calcula trayectorias con restricciones de ancho de banda o afinidad, reserva capacidad explícita y protege enlaces o nodos en menos de **50 ms con Fast Reroute (FRR)**. De forma complementaria, los operadores despliegan servicios **L2VPN** (**VPWS**, **VPLS** y **EVPN**) para extender redes Ethernet entre sedes.

## MPLS Traffic Engineering: TED, CSPF, RSVP-TE y FRR

Para levantar túneles TE unidireccionales desde el router **Head-End** hasta el **Tail-End**, MPLS TE coordina cuatro elementos:
1. **IGP + TED (Traffic Engineering Database):** OSPF mediante **Opaque LSAs Type 10** e IS-IS mediante **TLV 22/135** wide metrics inundan ancho de banda reservable, métricas TE y afinidades para poblar la **TED**.
2. **CSPF (Constrained Shortest Path First):** el Head-End ejecuta CSPF sobre la TED para calcular un camino explícito (`ERO`) que satisfaga las restricciones de ancho de banda del túnel.
3. **Señalización RSVP-TE:** el Head-End envía **RSVP `Path`** siguiendo el ERO y el Tail-End responde con **RSVP `Resv`**, asignando etiquetas y descontando el ancho de banda reservado salto a salto.
4. **Fast Reroute (FRR):** el router anterior al fallo (**PLR**) precalcula túneles de respaldo **NHOP** (protege enlace) o **NNHOP** (protege el siguiente nodo completo) para conmutar en menos de **50 ms** sin esperar al recalculo del Head-End.

## Evolución L2VPN: VPWS, VPLS y EVPN

| Servicio L2VPN | Topología emulada | Señalización | Aprendizaje MAC y Multihoming |
| :--- | :--- | :--- | :--- |
| **VPWS (AToM / EoMPLS)** | **Punto a punto** (`xconnect`) | LDP dirigido o BGP | Sin aprendizaje MAC (conmuta puerto/VLAN al pseudowire) |
| **VPLS (LDP / BGP)** | **Multipunto** (switch distribuido) | LDP full-mesh o BGP AD | Plano de datos (*Flood-and-Learn*); multihoming Activo/Pasivo; **Split-Horizon** entre PWs |
| **EVPN-MPLS (RFC 7432)** | **Multipunto + IRB** | **MP-BGP `l2vpn evpn`** | **Plano de control BGP** (MAC/IP); **All-Active ESI** sin STP |

En **VPLS basado en LDP**, cada PE mantiene una malla completa de pseudowires dentro del VFI (*Virtual Forwarding Instance*). Para evitar bucles L2 sin ejecutar Spanning Tree a través del núcleo MPLS, VPLS aplica la regla de **Split-Horizon**: ninguna trama recibida por un pseudowire del core puede reenviarse hacia otro pseudowire del mismo VFI, únicamente hacia los circuitos locales (**Attachment Circuits**). **EVPN** supera estas limitaciones moviendo el aprendizaje MAC a BGP Type 2, habilitando **Supresión ARP** y permitiendo multihoming **All-Active** sin riesgo de bucles.

## Configuración y verificación de MPLS TE FRR y VPWS en IOS-XE

```text
! --- 1. MPLS TE + OSPF Type 10 + RSVP en interfaces core ---
mpls traffic-eng tunnels
!
interface GigabitEthernet0/0
 ip address 10.0.12.1 255.255.255.252
 mpls ip
 mpls traffic-eng tunnels
 ip rsvp bandwidth 100000 50000
!
router ospf 1
 mpls traffic-eng area 0
 mpls traffic-eng router-id Loopback0
!
! --- 2. Tunel MPLS TE Head-End con FRR y Autoroute ---
interface Tunnel10
 ip unnumbered Loopback0
 tunnel mode mpls traffic-eng
 tunnel destination 10.255.0.3
 tunnel mpls traffic-eng autoroute announce
 tunnel mpls traffic-eng priority 2 2
 tunnel mpls traffic-eng bandwidth 20000
 tunnel mpls traffic-eng path-option 1 dynamic
 tunnel mpls traffic-eng fast-reroute
!
! --- 3. Servicio L2VPN VPWS (EoMPLS xconnect) ---
interface GigabitEthernet0/2.100
 encapsulation dot1Q 100
 xconnect 10.255.0.3 100 encapsulation mpls
```

Comandos para validar la TED, reservas RSVP, protección FRR y pseudowires VPWS:

```text
PE1# show mpls traffic-eng topology
PE1# show mpls traffic-eng tunnels Tunnel10
PE1# show mpls traffic-eng fast-reroute database
PE1# show ip rsvp reservation
PE1# show mpls l2transport vc
```

## Rutas Explícitas, Afinidades de Enlace y Métodos de Inyección de Tráfico TE

Además de `path-option dynamic` (donde CSPF calcula la mejor ruta según métrica TE y ancho de banda disponible), MPLS-TE permite forzar rutas exactas salto a salto mediante **Explicit Paths** (por ejemplo para evitar un país/enlace específico o garantizar diversidad física estricta entre túneles primario y secundario) y restringir qué enlaces pueden usarse mediante **Link Affinities / Attribute Flags** (`mpls traffic-eng attribute-flags`).

### Cómo Entra el Tráfico IP en un Túnel MPLS-TE
Configurar el túnel en estado `UP/UP` no desvía tráfico por sí solo; en Cisco IOS-XE existen tres mecanismos principales para atraer prefijos hacia `Tunnel10`:
1. **Rutas Estáticas:** `ip route 10.200.0.0 255.255.255.0 Tunnel10`. Simple, pero sin adaptación dinámica ante múltiples destinos.
2. **Autoroute Announce (`tunnel mpls traffic-eng autoroute announce`):** El IGP (OSPF/IS-IS) trata el túnel como una interfaz punto a punto saliente directa hacia el Tail-End **únicamente en el cálculo SPF local del Head-End**, desviando todo tráfico destinado detrás de ese PE hacia el túnel sin alterar al resto de la red.
3. **Forwarding Adjacency (`tunnel mpls traffic-eng forwarding-adj`):** Anuncia el túnel TE como un enlace virtual dentro del LSA/LSP del IGP hacia **todos** los routers del área, permitiendo que nodos aguas arriba aprovechen el túnel de ingeniería de tráfico.

### Ejemplo de Configuración de VPLS (Multipunto L2VPN con VFI)
```text
l2 vfi VPLS_CORP manual
 vpn id 200
 neighbor 10.255.0.2 encapsulation mpls
 neighbor 10.255.0.3 encapsulation mpls
!
interface Vlan200
 no ip address
 xconnect vfi VPLS_CORP
```
Observa cómo `l2 vfi` requiere enumerar todos los PEs remotos manualmente (malla completa o autodiscovery vía BGP), aplicando automáticamente **Split-Horizon** entre todos los `neighbor` de pseudowire para prevenir bucles L2 en el núcleo sin ejecutar STP.

## Errores comunes

- Habilitar `mpls traffic-eng tunnels` olvidando `ip rsvp bandwidth` en alguna interfaz del camino: CSPF verá `0 kbps` disponibles y el túnel quedará `Down`.
- Configurar `Tunnel10` sin `tunnel mpls traffic-eng autoroute announce` ni rutas estáticas hacia el túnel: el túnel subirá a `UP`, pero el IGP no enviará tráfico por él.
- Dejar una `ip address` en la subinterfaz con `xconnect` o tener discrepancia de **MTU** entre ambos PEs en VPWS/VPLS: el pseudowire no pasará a `UP`.
- Configurar prioridades `Setup` más favorables que `Hold` (ej. `priority 1 7`), causando ciclos continuos de desalojo (*re-preemption*) entre túneles.

## Checklist antes de avanzar

- [ ] Explicar cómo **TED** (OSPF Type 10 / IS-IS wide), **CSPF** y **RSVP (`Path`/`Resv`)** construyen túneles TE.
- [ ] Diferenciar protección de enlace (**NHOP**) frente a protección de nodo (**NNHOP**) en MPLS TE FRR.
- [ ] Comparar **VPWS**, **VPLS** (regla Split-Horizon sobre pseudowires) y **EVPN** (BGP + All-Active ESI).
- [ ] Verificar reservas y circuitos con `show ip rsvp reservation`, `show mpls traffic-eng tunnels` y `show mpls l2transport vc`.

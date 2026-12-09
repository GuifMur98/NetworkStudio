---
title: "CCNP 02 · Fabrics Empresariales: VXLAN BGP EVPN, SD-WAN, Cisco ACI y SD-Access"
order: 31
category: "Cisco CCNP"
description: "Guía arquitectónica CCNP sobre redes basadas en Overlays y SDN: VXLAN BGP EVPN en Data Center, Cisco SD-WAN con OMP/AAR, Cisco ACI basado en intención y Cisco SD-Access con LISP, VXLAN-GPO y TrustSec SGT."
readTimeMinutes: 50
---

# Manual de Arquitectura CCNP: Fabrics Empresariales, Overlays e Intent-Based Networking

## 1. Propósito Operativo: Del Enrutamiento Tradicional al Paradigma Underlay / Overlay

Las redes empresariales clásicas construidas con Spanning Tree Protocol (STP), VLANs extendidas y ACLs basadas en direcciones IP estáticas colapsaron ante tres demandas modernas: movilidad instantánea de máquinas virtuales y usuarios inalámbricos sin reconfigurar gateways, encapsulación multi-inquilino (*multi-tenancy*) sobre infraestructuras físicas compartidas y seguridad **Zero-Trust** independiente de la topología física.

La solución transversal en el currículo **CCNP Enterprise (350-401 ENCOR)** y **Data Center (350-601 DCCOR)** consiste en desacoplar la red en dos planos lógicos independientes:
- **Underlay (Plano Físico de Transporte):** Una red IP pura L3 (Spine-Leaf en Data Center/Campus o circuitos MPLS/Internet/LTE en WAN) cuya única responsabilidad es ofrecer alcanzabilidad IP redundante, convergente y de alta velocidad hacia las interfaces `Loopback` de los nodos de borde (`VTEP`, `RLOC`, `TLOC` o `TEP`), con una **MTU Jumbo** suficiente (`>= 1550` bytes en WAN y `9000–9216` bytes en DC/Campus) para transportar cabeceras de encapsulación sin fragmentar.
- **Overlay (Plano Lógico Virtualizado):** Túneles dinámicos punto a multipunto que encapsulan tramas Ethernet o paquetes IP de usuario, transportando identidad de segmento (**VNI / VNID**) e identidad de seguridad (**SGT / Class-ID**) directamente en el encabezado del paquete.

---

## 2. Anatomía Comparativa de los Cuatro Fabrics Modernos

Aunque responden a casos de uso distintos (Data Center abierto, WAN multi-transporte, Data Center SDN automatizado y Campus empresarial), los cuatro fabrics comparten la separación estricta entre **Plano de Gestión/Orquestación**, **Plano de Control** y **Plano de Datos**.

![Comparativa de Fabrics Enterprise CCNP: VXLAN EVPN, SD-WAN, Cisco ACI y SD-Access](/illustrations/manuals/ccnp-02-fabric-sdwan-vxlan-evpn-aci-y-sdaccess.svg)

| Dimensión Técnica | VXLAN BGP EVPN (NX-OS) | Cisco SD-WAN | Cisco ACI (N9K ACI Mode) | Cisco SD-Access (Campus) |
| :--- | :--- | :--- | :--- | :--- |
| **Ámbito Principal** | Data Center Multi-Pod / Multi-Site | WAN Empresarial Multi-Transporte | Data Center SDN Orientado a Aplicaciones | Campus Cableado e Inalámbrico |
| **Underlay** | OSPF / IS-IS / eBGP + PIM-SM (o Ingress Replication) | Circuitos MPLS, Internet (DIA), 4G/5G | IS-IS interno automatizado + COOP | IS-IS automatizado (LAN Automation) |
| **Plano de Control** | **MP-BGP L2VPN EVPN** (Route Types 2, 3, 5) | **vSmart** mediante protocolo **OMP** | **APIC** (política) + **COOP** en Spines + MP-BGP | **LISP** (Map-Server / Map-Resolver) |
| **Plano de Datos** | **VXLAN** (UDP `4789`) con VNI `24 bits` | **IPsec / GRE** entre TLOCs | **iVXLAN** (incluye VNID + Source Class-ID) | **VXLAN-GPO** (UDP `4789`, VNID + SGT) |
| **Gestión / Orquestación** | CLI / NDFC (Nexus Dashboard Fabric Controller) | **vManage** + Orquestador **vBond** | Clúster **APIC** (3+ nodos fuera de banda) | **Cisco Catalyst Center** + **Cisco ISE** |
| **Modelo de Gateway** | **Anycast Gateway** distribuido en todos los Leafs | Gateway local por VPN/VRF en cEdge/vEdge | **Anycast Gateway** en todos los Leafs | **Anycast Gateway** en Fabric Edge Nodes |
| **Segmentación Nativa** | VRF (L3 VNI) + VLAN/VNI (L2 VNI) | VPN IDs (`VPN 0`, `VPN 512`, Service VPNs) | **Tenant → VRF → BD → EPG ↔ Contracts** | Macro (**VN**) + Micro (**SGT TrustSec**) |

---

## 3. Deep-Dive Técnico por Fabric

### A. VXLAN BGP EVPN (Data Center Estándar Abierto)

En el pasado, VXLAN utilizaba aprendizaje por inundación (*flood-and-learn*) multicast, lo que replicaba el comportamiento ineficiente del Ethernet tradicional. **BGP EVPN (RFC 7432 / RFC 8365)** elimina la inundación desconocida reemplazándola por un plano de control BGP que distribuye direcciones MAC e IP como rutas:
- **Route Type 2 (MAC/IP Advertisement):** Cuando un servidor se conecta a un switch Leaf (**VTEP**), el Leaf aprende su MAC (y su IP vía ARP/ND) y la publica por MP-BGP hacia los Spines (*Route Reflectors*). Así, el resto de los Leafs saben exactamente a qué VTEP remoto enviar el tráfico unicast sin enviar ARP Broadcast por el núcleo (habilitando **ARP Suppression**).
- **Route Type 3 (Inclusive Multicast Ethernet Tag):** Construye el árbol de distribución para tráfico **BUM** (*Broadcast, Unknown Unicast, Multicast*), ya sea mediante grupos multicast en el underlay o mediante replicación en origen (*Ingress Replication*).
- **Route Type 5 (IP Prefix Route):** Anuncia prefijos IP completos para enrutamiento entre subredes/VRFs o conectividad externa hacia L3Out.

En diseño moderno se emplea **Symmetric IRB (*Integrated Routing and Bridging*)**: cada VRF posee un **L3 VNI** dedicado (`vrf context CORP`), mientras cada VLAN mapea a un **L2 VNI**. Todos los Leafs comparten la misma dirección IP y la misma MAC virtual (**Anycast Gateway**), permitiendo que una máquina virtual migre de un rack a otro sin cambiar de puerta de enlace ni experimentar pérdida de paquetes.

### B. Cisco SD-WAN: Orquestación vBond, Control OMP y App-Aware Routing

Cisco SD-WAN separa físicamente los cuatro planos en componentes especializados:
1. **vBond (Orquestador):** Único componente con IP pública fija (o detrás de NAT 1:1). Autentica inicialmente a los routers **cEdge/vEdge** mediante certificados X.509, facilita el *NAT traversal* y les entrega las direcciones IP de los controladores **vManage** y **vSmart**.
2. **vManage (Plano de Gestión):** Consola centralizada que gestiona configuraciones mediante *Feature Templates* y *Device Templates* (o *Configuration Groups*), telemetría y distribución de certificados.
3. **vSmart (Plano de Control):** Recibe y distribuye rutas, políticas y claves IPsec mediante el protocolo **OMP (*Overlay Management Protocol*)** sobre túneles DTLS/TLS persistentes. OMP anuncia tres tipos de información:
   - **OMP Routes (vRoutes):** Prefijos internos de las *Service VPNs* (ej. `VPN 10` Corporativa) asociados a un TLOC.
   - **TLOCs (*Transport Locators*):** Tupla única `{System-IP, Color (mpls / biz-internet / lte), Encapsulation (ipsec / gre)}` que identifica cada interfaz WAN física de un router.
   - **Service Routes:** Inserción de servicios (firewalls, IPS) en el camino del tráfico.
4. **cEdge / vEdge (Plano de Datos):** Forman túneles **IPsec** directamente entre sí sobre el underlay (el tráfico de datos **nunca** pasa por vSmart ni vManage). Ejecutan **BFD** continuo sobre cada túnel IPsec para medir pérdida de paquetes, latencia y *jitter*. Con **App-Aware Routing (AAR)**, si el enlace `mpls` supera `150 ms` de latencia o `1%` de pérdida, el tráfico de voz/video conmuta instantáneamente al túnel `biz-internet` sin cortar la sesión.

### C. Cisco ACI (*Application Centric Infrastructure*)

Cisco ACI transforma el Data Center en una única fábrica automatizada gestionada por un clúster **APIC (*Application Policy Infrastructure Controller*)**. A diferencia de un controlador OpenFlow clásico, **el APIC nunca participa en el reenvío de paquetes en tiempo real**; si todos los APIC se apagan, el plano de datos y el plano de control interno (**IS-IS** + **COOP** entre Leafs y Spines) continúan conmutando normalmente.

El modelo lógico de ACI sigue una jerarquía estricta orientada a **Zero-Trust por lista blanca**:
- **Tenant:** Unidad de aislamiento administrativo y de recursos (ej. `Tenant_Prod`, `common`, `mgmt`).
- **VRF (Private Network):** Dominio de enrutamiento L3 independiente dentro del Tenant.
- **Bridge Domain (BD):** Contenedor L2 equivalente a un dominio de broadcast, donde residen las subredes IP (Anycast Gateway del fabric).
- **EPG (*Endpoint Group*):** Agrupación lógica de servidores/contenedores (por puerto/VLAN, subred o etiqueta VMM de VMware/Kubernetes). **Por defecto, dos EPGs distintos no pueden comunicarse aunque compartan el mismo Bridge Domain.**
- **Contracts (Contratos):** Definen explícitamente qué puertos TCP/UDP están permitidos entre un EPG *Consumer* y un EPG *Provider*. La aplicación de estas reglas ocurre directamente en el ASIC del switch Leaf utilizando el **Source Class-ID** transportado en la cabecera **iVXLAN**.

### D. Cisco SD-Access (Campus Basado en Identidad)

**SD-Access** lleva la automatización Zero-Trust al campus cableado e inalámbrico mediante la integración de **Cisco Catalyst Center** y **Cisco ISE**:
- **Underlay:** Catalyst Center descubre los switches mediante PnP (*Plug and Play*) y despliega automáticamente **IS-IS** punto a punto para dar alcanzabilidad a las `Loopback0` (**RLOCs**).
- **Plano de Control LISP:** En lugar de inundar tablas MAC/ARP por todo el campus o mantener sesiones BGP masivas en switches de acceso, los **Fabric Edge Nodes** registran la IP/MAC (**EID**) de cada usuario autenticado por 802.1X/MAB en el **Control Plane Node (LISP Map-Server / Map-Resolver)**. Cuando un usuario en el Edificio A envía tráfico hacia otro en el Edificio B, el switch Edge consulta al Map-Server (*Map-Request / Map-Reply*) dónde reside el EID destino y encapsula el paquete hacia su RLOC.
- **Plano de Datos VXLAN-GPO:** Encapsula la trama original añadiendo dos identificadores clave: el **VNID** (Macro-segmentación equivalente a una Virtual Network / VRF, ej. `VN_Empleados`, `VN_IoT`) y el **SGT (*Security Group Tag* de 16 bits)** asignado dinámicamente por Cisco ISE tras validar identidad y postura del dispositivo. El switch de destino aplica la matriz **SGACL** en hardware sin depender de la dirección IP del cliente.

---

## 4. Comparativa de Encapsulación y Mecanismos de Segmentación

| Elemento Técnico | VXLAN EVPN | Cisco SD-WAN | Cisco ACI | Cisco SD-Access |
| :--- | :--- | :--- | :--- | :--- |
| **Encabezado Overlay** | UDP `4789` + VXLAN (8B) | ESP/IPsec (NAT-T `4500`) + GRE opcional | UDP `4789` + **iVXLAN** (lleva `SGT/Class-ID`) | UDP `4789` + **VXLAN-GPO** (lleva `VNID` + `SGT`) |
| **Overhead Típico** | `50–54 bytes` | `56–84 bytes` (IPsec + ESP + HMAC) | `50 bytes` (en Spine-Leaf interno) | `50–54 bytes` |
| **Resolución de Destino** | MP-BGP EVPN MAC/IP RIB | Tabla OMP en vSmart | Base **COOP** distribuida en Spines | **LISP Map-Cache** bajo demanda |
| **Salida Externa (L3Out)** | Border Leaf (BGP / OSPF VRF-Lite) | Service VPN hacia DIA / MPLS | Border Leaf **L3Out** (OSPF/BGP/Static) | **Fabric Border Node** + Fusion Router |

---

## 5. Configuraciones Completas y Salidas de Verificación

### Bloque 1: Cisco NX-OS VXLAN BGP EVPN (Leaf VTEP + Symmetric IRB)

```cisco
! === LEAF-1 (Cisco Nexus 9000 NX-OS) ===
nv overlay evpn
feature ospf
feature bgp
feature pim
feature interface-vlan
feature vn-segment-vlan-based
feature nv overlay

fabric forwarding anycast-gateway-mac 0000.2222.3333

! Underlay OSPF + PIM en interfaz hacia Spine
interface Ethernet1/1
  no switchport
  mtu 9216
  ip address 10.0.1.1/30
  ip router ospf UNDERLAY area 0.0.0.0
  ip pim sparse-mode
  no shutdown

interface loopback0
  ip address 10.255.1.1/32
  ip router ospf UNDERLAY area 0.0.0.0
  ip pim sparse-mode

! Mapeo VLAN -> VNI (L2 VNI y L3 VNI para VRF CORP)
vlan 10
  name WEB_TIER
  vn-segment 10010
vlan 999
  name L3VNI_CORP
  vn-segment 50999

vrf context CORP
  vni 50999
  rd auto
  address-family ipv4 unicast
    route-target both auto
    route-target both auto evpn

interface Vlan10
  no shutdown
  vrf member CORP
  ip address 192.168.10.1/24
  fabric forwarding mode anycast-gateway

interface Vlan999
  no shutdown
  vrf member CORP
  ip forward

interface nve1
  no shutdown
  host-reachability protocol bgp
  source-interface loopback0
  member vni 50999 associate-vrf
  member vni 10010
    suppress-arp
    mcast-group 239.1.1.10

router bgp 65100
  router-id 10.255.1.1
  neighbor 10.255.0.101 remote-as 65100
    description SPINE-1-RR
    update-source loopback0
    address-family l2vpn evpn
      send-community both
evpn
  vni 10010 l2
    rd auto
    route-target import auto
    route-target export auto
```

Verificación del plano de control EVPN y túneles NVE en NX-OS:

```text
LEAF-1# show bgp l2vpn evpn summary
Neighbor        V    AS MsgRcvd MsgSent   TblVer  InQ OutQ Up/Down  State/PfxRcd
10.255.0.101    4 65100    4921    4810      312    0    0 12:41:09 28

LEAF-1# show nve peers
Interface Peer-IP          State LearnType Uptime   Router-Mac
--------- ---------------- ----- --------- -------- -----------------
nve1      10.255.1.2       Up    CP        12:39:44 5000.0002.0007

LEAF-1# show bgp l2vpn evpn route-type 2
BGP routing table information for VRF default, address family L2VPN EVPN
*>l[2]:[0]:[0]:[48]:[0050.5689.11aa]:[32]:[192.168.10.15]/272
                      10.255.1.1                        100      32768 i
*>i[2]:[0]:[0]:[48]:[0050.5689.22bb]:[32]:[192.168.10.28]/272
                      10.255.1.2                        100          0 i
```

### Bloque 2: Cisco SD-WAN (Política AAR en vSmart + Verificación cEdge)

```yaml
# Política Centralizada de App-Aware Routing (concepto vManage / vSmart CLI)
policy:
  sla-class:
    - name: SLA-VOZ-CRITICA
      loss: 1        # Máximo 1% pérdida de paquetes
      latency: 120   # Máximo 120 ms RTT
      jitter: 20     # Máximo 20 ms jitter
  app-route-policy:
    name: AAR-CORP-POLICY
    vpn-list: VPN-10-CORP
    sequences:
      - seq: 10
        match:
          app-list: [cisco-webex, sip, rtp-audio]
        action:
          sla-class: SLA-VOZ-CRITICA
          preferred-color: mpls
          fallback-to-best-path: true
```

Inspección operativa en un router de sucursal **cEdge (IOS-XE SD-WAN)**:

```text
cEdge-SUC04# show sdwan omp peers
R = routes received, I = routes installed, S = routes sent
                          DOMAIN    OVERLAY   SITE
PEER             TYPE     ID        ID        ID    STATE    UPTIME           R/I/S
------------------------------------------------------------------------------------------
10.255.255.11    vsmart   1         1         100   up       5d:14h:22m:10s   42/38/12
10.255.255.12    vsmart   1         1         100   up       5d:14h:21m:58s   42/0/12

cEdge-SUC04# show sdwan bfd sessions
SRC IP          DST IP          PROTO  SRC PORT DST PORT SYSTEM IP       STATE  LOSS  LATENCY
172.16.10.2     172.16.20.2     ipsec  12346    12366    10.255.10.1     up     0%    18ms
198.51.100.2    203.0.113.2     ipsec  12386    12406    10.255.10.1     up     0%    34ms
```

### Bloque 3: Cisco SD-Access (LISP, VXLAN-GPO y Verificación TrustSec SGT)

```cisco
! === Configuracion conceptual generada por Catalyst Center en Fabric Edge ===
cts role-based enforcement
cts role-based enforcement vlan-list 1020
!
router lisp
 locator-table default
 instance-id 4099
  service ipv4
   eid-table vrf VN_CORPORATIVA
   database-mapping 10.100.20.0/24 locator-set RLOC_LOCAL
   map-cache 0.0.0.0/0 map-request
   exit-service-ipv4
  exit
!
interface Vlan1020
 description Anycast Gateway Campus - VN_CORPORATIVA
 vrf forwarding VN_CORPORATIVA
 ip address 10.100.20.1 255.255.255.0
 lisp mobility l2-dynamic-eid-1020
```

```text
Edge-Edificio-A# show lisp session
Sessions for VRF default, total: 2, established: 2
Peer                           State      Up/Down        In/Out    Users
10.255.0.200:4342              Up         14d02h11m      128/134   2
10.255.0.201:4342              Up         14d02h11m      120/126   2

Edge-Edificio-A# show cts role-based permissions
IPv4 Role-based permissions default:
        Deny IP-00
IPv4 Role-based permissions from group 4:Employees to group 10:PCI_Servers:
        PERMIT_HTTPS-00
```

---

## 6. Escenario Práctico Resuelto: Integración Campus SD-Access + SD-WAN + Data Center VXLAN EVPN

**Situación:** Una organización conecta su campus **SD-Access** (`VN_CORPORATIVA`, SGT `4:Employees`) hacia servidores internos alojados en un Data Center **VXLAN BGP EVPN** (`VRF CORP`, `VNI 10010`), atravesando una red WAN **Cisco SD-WAN** (`VPN 10`). Tras el despliegue inicial, los usuarios del campus acceden a ping ICMP sin problemas, pero todas las sesiones HTTPS (TLS) y transferencias SMB hacia el Data Center se quedan colgadas justo después del *TCP 3-Way Handshake*.

**Análisis de Ingeniería Paso a Paso:**
1. **Aislamiento del Fallo por Capa:** El ping pequeño (`64 bytes`) funciona porque no excede la MTU efectiva del túnel, demostrando que el plano de control **LISP** (en SD-Access), **OMP** (en SD-WAN) y **BGP EVPN** (en Data Center) resuelven correctamente las rutas.
2. **Cálculo del Overhead Acumulado y MTU Blackhole:**
   - En el borde **SD-Access** (`Border Node`), se desencapsula VXLAN-GPO, conservando la VRF (`VN_CORPORATIVA` mapeada a `VPN 10` de SD-WAN) y propagando el SGT mediante **SXP** o **Inline Tagging (CMD)** hacia el router cEdge.
   - En **SD-WAN**, el paquete entra a un túnel **IPsec** sobre un circuito Internet cuya interfaz física tiene MTU `1500 bytes`. La cabecera IPsec + ESP + UDP NAT-T añade `~68 bytes`. Si un paquete TCP de `1500 bytes` llega con el bit **DF (*Don't Fragment*)** activado y la PMTUD está bloqueada por firewalls intermedios, los paquetes `ClientHello` TLS grandes o cargas de datos se descartan silenciosamente (*MTU Blackhole*).
3. **Resolución Definitiva:**
   - Ajustar **`ip tcp adjust-mss 1350`** en las interfaces de servicio del cEdge (y en el *Anycast Gateway* SVI de Edge/Border si es necesario) para que el MSS negociado en el `SYN`/`SYN-ACK` no supere `1350 bytes`.
   - Elevar la MTU del **Underlay** tanto en el Campus (`mtu 9100` en enlaces troncales L3 IS-IS) como en el Data Center (`mtu 9216` en NX-OS).
   - Verificar con `ping vrf VN_CORPORATIVA 192.168.10.15 size 1400 df-bit` y validar que las sesiones TLS se completan con éxito.

---

## 7. Errores Comunes y Troubleshooting en Producción

1. **Fragmentación y caída silenciosa por MTU insuficiente en el Underlay:** Es la causa número uno de fallos en los cuatro fabrics. VXLAN añade `50 bytes` e IPsec añade hasta `84 bytes`. Si las interfaces físicas del spine-leaf permanecen en `1500 bytes`, el tráfico normal TCP se descartará. **Verificación:** `ping <VTEP_remoto> df-bit packet-size 8900` en Data Center o `adjust-mss` en WAN.
2. **Anycast Gateway MAC inconsistente entre Leafs (VXLAN EVPN / ACI / SD-Access):** Si dos Leafs tienen diferente `fabric forwarding anycast-gateway-mac`, cuando una VM o usuario haga *roaming* seguirá enviando tramas Ethernet hacia la MAC del Leaf anterior hasta que expire su caché ARP. **Solución:** Estandarizar idéntica MAC virtual en todos los Leafs del fabric.
3. **Fallo de control plane SD-WAN por desincronización de certificados o NTP:** Los túneles DTLS/TLS hacia `vBond` y `vSmart` dependen de certificados X.509 con fechas de validez estrictas. Un reloj incorrecto en un `cEdge` impide formar sesiones OMP. **Verificación:** `show sdwan control connections-history` y validar sincronización NTP en `VPN 0`.
4. **Falta de mapeo de puertos/contratos en Cisco ACI (Drop Silencioso por `implicit deny`):** Un administrador migra dos servidores a diferentes EPGs en ACI esperando conectividad por pertenecer al mismo Bridge Domain. ACI bloquea todo tráfico inter-EPG sin un *Contract* explícito. **Verificación:** Ejecutar `moquery` o inspeccionar contadores de drops por contrato (`Contract Drop`) en APIC.
5. **Bucle o pérdida en Border Node de SD-Access por falta de ruta de retorno SGT/VRF:** Si el *Fusion Router* externo no tiene rutas de retorno hacia las subredes EID del campus o no participa en la distribución **SXP**, las políticas TrustSec en el Data Center no reconocerán el SGT del usuario. **Solución:** Validar `show cts sxp connections` y las tablas de enrutamiento VRF en el Fusion Router.
6. **Multicast mal configurado en el Underlay de VXLAN EVPN:** Si `PIM Sparse-Mode` o el `Anycast RP` fallan en el underlay, el tráfico Unicast conocido (aprendido por `RT-2`) funciona, pero las peticiones ARP/Broadcast (`RT-3`) nunca llegan a los Leafs remotos. **Verificación:** `show ip pim neighbor` y `show ip mroute` para el grupo multicast del VNI.

---

## 8. Checklist de Dominio y Verificación Rápida

- [ ] **Separación Underlay / Overlay:** Tienes claridad total sobre qué protocolo pertenece al transporte físico (IS-IS/OSPF/Circuitos WAN) y qué protocolo gobierna el overlay (MP-BGP EVPN, OMP, COOP, LISP).
- [ ] **Presupuesto de MTU Validado:** Todas las interfaces físicas del underlay DC/Campus operan en Jumbo MTU (`>= 9000–9216`), y los bordes WAN aplican `tcp adjust-mss` (`1350–1360 bytes`).
- [ ] **VXLAN BGP EVPN:** `show bgp l2vpn evpn` muestra rutas `RT-2`, `RT-3` y `RT-5`; `show nve peers` reporta estado `Up` en modo Control-Plane (`CP`).
- [ ] **Cisco SD-WAN:** `show sdwan control connections` muestra conexión DTLS/TLS estable con `vManage`, `vBond` y `vSmart`; `show sdwan bfd sessions` confirma pérdida y latencia dentro de los umbrales AAR.
- [ ] **Cisco ACI:** Comprendes el flujo `Tenant → VRF → BD → EPG ↔ Contract` y sabes que las políticas operan en hardware Leaf mediante Class-ID sin pasar datos por el APIC.
- [ ] **Cisco SD-Access:** Diferencias claramente `EID` vs `RLOC`, `VN` (Macro) vs `SGT` (Micro), y validas sesiones LISP (`4342`) y tablas TrustSec (`show cts role-based permissions`).

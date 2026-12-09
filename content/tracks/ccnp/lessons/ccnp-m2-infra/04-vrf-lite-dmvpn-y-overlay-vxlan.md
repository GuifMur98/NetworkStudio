---
title: "Virtualización de Red: VRF-Lite, DMVPN Phase 1–3 y Overlay VXLAN/LISP"
order: 4
duration: 55
objectives:
  - "Aislar múltiples tablas de enrutamiento independientes en un mismo router mediante VRF-Lite y Route Leaking."
  - "Diseñar topologías VPN dinámicas Hub-and-Spoke / Spoke-to-Spoke con DMVPN (mGRE + NHRP + IPsec)."
  - "Comprender la separación Underlay/Overlay de SD-Access basada en VXLAN (Data Plane) y LISP (Control Plane)."
examTopics: ["ENCOR-1.3", "ENCOR-2.3"]
lab: "ccnp-39-vrf-lite-route-leaking"
quiz:
  - q: "¿Qué permite ejecutar VRF-Lite en un router Cisco sin necesidad de MPLS core?"
    options:
      - "Mantener múltiples tablas RIB/FIB aisladas coexistiendo incluso con subredes IP solapadas en el mismo chasis"
      - "Aumentar la frecuencia de reloj de la CPU"
      - "Sustituir todos los switches L2"
      - "Eliminar el uso de interfaces VLAN"
    answer: 0
    explain: "Cada VRF posee su propia tabla de enrutamiento y subinterfaces separadas, ideal para multi-tenant o segmentación de invitados/corporativa."
  - q: "¿Qué protocolo resuelve la IP pública dinámica de los Spokes en DMVPN mapeando IP túnel -> NBMA pública?"
    options:
      - "NHRP (Next Hop Resolution Protocol)"
      - "ARP Proxy"
      - "LDP"
      - "OSPF Type 7"
    answer: 0
    explain: "En DMVPN, cada Spoke se registra en el Hub (NHS) vía NHRP y consulta la IP NBMA de otros Spokes para crear túneles dinámicos directos en Phase 2/3."
  - q: "En Cisco SD-Access Campus Fabric, ¿qué par de protocolos conforman Control Plane y Data Plane del Overlay?"
    options:
      - "LISP (Control Plane para EID -> RLOC) y VXLAN (Data Plane encapsulando SGT y VNID sobre UDP 4789)"
      - "RIPv2 y Frame-Relay"
      - "VTPv1 y Telnet"
      - "EIGRP y AH"
    answer: 0
    explain: "LISP resuelve dónde vive cada endpoint (EID en qué RLOC/Edge) y VXLAN transporta tramas L2/L3 junto al Security Group Tag (SGT)."
  - q: "¿Qué atributo se utiliza en MP-BGP / VRF Route Leaking para controlar qué prefijos se importan y exportan entre dos VRFs en un mismo router?"
    options:
      - "Route Target (RT) import/export junto al Route Distinguisher (RD)"
      - "VLAN Native ID"
      - "Spanning-Tree Priority"
      - "DHCP Option 82"
    answer: 0
    explain: "RD hace único al prefijo solapado; Route Targets (RT) import/export definen exactamente entre qué VRFs se intercambian rutas vía MP-BGP."
---
## Para qué sirve este tema

La virtualización de red permite multiplicar la utilidad de la infraestructura física sin comprometer el aislamiento lógico. En un edificio multi-tenant, un entorno corporativo con red de invitados o una fusión con direcciones IP privadas solapadas (`10.10.0.0/16` en dos empresas distintas), **VRF-Lite** crea múltiples routers virtuales independientes dentro de un mismo chasis físico sin requerir MPLS. Por su parte, las redes WAN y de campus modernas aplican el paradigma **Underlay / Overlay**: construyen una base IP simple y resiliente (Underlay) sobre la cual montan topologías virtuales dinámicas como **DMVPN** en la WAN o **LISP + VXLAN** en Cisco SD-Access.

## Segmentación L3 con VRF-Lite y Route Leaking

**VRF (Virtual Routing and Forwarding)** divide un único router físico en múltiples instancias aisladas de tabla de enrutamiento (**RIB**) y tabla de reenvío hardware (**FIB/CEF**). Cuando se utiliza sin MPLS ni MP-BGP en el núcleo, la técnica recibe el nombre de **VRF-Lite**. Cada interfaz o subinterfaz 802.1Q se asocia a una única VRF (`vrf forwarding <nombre>`), de modo que el tráfico que ingresa por una VRF nunca puede saltar a otra VRF salvo que se configure explícitamente **Route Leaking**.

Existen dos métodos principales para compartir servicios comunes (como acceso a un firewall centralizado o DNS compartido) entre dos VRFs locales en un mismo router:
- **Rutas estáticas inter-VRF:** apuntando a la IP del siguiente salto en la tabla global o especificando la interfaz y VRF destino (`ip route vrf CLIENTE_A 192.168.99.0 255.255.255.0 GigabitEthernet0/2 192.168.99.2 global`).
- **Route Leaking con MP-BGP local:** asigna un **Route Distinguisher (RD)** para volver único cada prefijo solapado (`RD + Prefijo IPv4 = VPNv4`) y utiliza **Route Targets (RT)** `import` / `export` para controlar con precisión quirúrgica qué prefijos se comparten entre VRFs.

| Concepto de Virtualización | Rol en el plano de control / datos | Alcance |
| :--- | :--- | :--- |
| **VRF-Lite** | Tablas RIB/FIB aisladas por interfaz/subinterfaz en el mismo router | Local al router (requiere subinterfaces o túneles por VRF entre routers) |
| **Route Distinguisher (RD)** | Prefijo de 64 bits (`ASN:NN` o `IP:NN`) que distingue IPs solapadas | Local a la base de datos BGP VPNv4; no define políticas |
| **Route Target (RT)** | Extended Community BGP (`import`/`export`) que filtra qué rutas entran a una VRF | Política de intercambio entre VRFs (Route Leaking o L3VPN) |
| **DMVPN (mGRE + NHRP + IPsec)** | Túneles multipunto dinámicos sobre cualquier transporte IP | WAN Hub-and-Spoke y Spoke-to-Spoke dinámico |
| **SD-Access (LISP + VXLAN)** | **LISP** mapea `EID -> RLOC` (Control Plane); **VXLAN** encapsula tramas + **SGT** (Data Plane) | Campus Fabric con movilidad de usuarios y microsegmentación |

## Separación Underlay y Overlay: DMVPN y Campus Fabric

En arquitecturas **Overlay**, el **Underlay** únicamente necesita entregar conectividad IP básica entre las direcciones físicas (o Loopbacks) de los extremos. Sobre ese transporte IP operan los túneles virtuales:
- **En WAN con DMVPN:** los routers **Spoke** forman una única interfaz **multipoint GRE (mGRE)** y se registran dinámicamente ante el **Hub** (Next Hop Server) mediante **NHRP (Next Hop Resolution Protocol)** asociando su IP privada del túnel con su IP pública física (**NBMA**). En **Fase 1**, el tráfico Spoke-to-Spoke cruza siempre el Hub; en **Fase 2**, los Spokes crean túneles directos consultando NHRP pero sin poder sumarizar en el Hub; y en **Fase 3** (`ip nhrp redirect` en Hub e `ip nhrp shortcut` en Spokes), se habilita tanto la sumarización en el Hub como túneles directos óptimos entre Spokes, protegidos extremo a extremo con IPsec.
- **En Campus SD-Access:** la matriz física de switches (Underlay IS-IS) no aprende las MACs ni las subredes de los usuarios finales. El **Control Plane LISP** mantiene un Map-Server donde cada switch de acceso (**Edge Node / RLOC**) registra qué direcciones IP/MAC (**EID**) tiene conectadas localmente. El **Data Plane VXLAN (UDP 4789)** encapsula la trama L2/L3 junto con el **VNI (24 bits)** y el **Security Group Tag (SGT)** de TrustSec para aplicar políticas independientemente de la ubicación física del usuario.

## Implementación de VRF-Lite con Route Leaking en Cisco IOS-XE

El siguiente ejemplo aísla `CLIENTE_A` y `SERVICIOS` en un mismo router utilizando `vrf definition` moderna (soporte IPv4/IPv6) y Route Leaking controlado mediante Route Targets y BGP:

```text
vrf definition CLIENTE_A
 rd 65100:10
 !
 address-family ipv4
  route-target export 65100:10
  route-target import 65100:10
  route-target import 65100:99
 exit-address-family
!
vrf definition SERVICIOS
 rd 65100:99
 !
 address-family ipv4
  route-target export 65100:99
  route-target import 65100:99
  route-target import 65100:10
 exit-address-family
!
interface GigabitEthernet0/1.10
 encapsulation dot1Q 10
 vrf forwarding CLIENTE_A
 ip address 10.10.10.1 255.255.255.0
!
interface GigabitEthernet0/1.99
 encapsulation dot1Q 99
 vrf forwarding SERVICIOS
 ip address 172.16.99.1 255.255.255.0
!
router bgp 65100
 address-family ipv4 vrf CLIENTE_A
  redistribute connected
 exit-address-family
 !
 address-family ipv4 vrf SERVICIOS
  redistribute connected
 exit-address-family
```

Para comprobar el aislamiento de las tablas, verificar las rutas filtradas entre VRFs y ejecutar pruebas de conectividad desde una instancia específica:

```text
R1# show ip vrf interfaces
R1# show ip route vrf CLIENTE_A
R1# ping vrf CLIENTE_A 172.16.99.10 source 10.10.10.1
```

## Errores comunes

- Configurar `ip address` antes de ejecutar `vrf forwarding <NOMBRE>` en la interfaz: por seguridad, Cisco IOS elimina automáticamente cualquier dirección IP previa al asociar la interfaz a una VRF.
- Confundir la función de `rd` y `route-target`: asignar el mismo `RD` esperando que dos VRFs compartan rutas automáticamente, o pensar que `RT` resuelve solapamientos IP por sí solo.
- Usar el comando heredado `ip vrf <NOMBRE>` cuando se necesita soporte dual-stack IPv4/IPv6: la sintaxis moderna recomendada en IOS-XE es `vrf definition <NOMBRE>` con `vrf forwarding`.
- Omitir el parámetro `vrf <NOMBRE>` al ejecutar `ping`, `traceroute` o `show ip route`, consultando accidentalmente la tabla de enrutamiento global vacía.

## Checklist antes de avanzar

- [ ] Diferenciar `vrf definition` / `vrf forwarding` de la sintaxis clásica `ip vrf` / `ip vrf forwarding`.
- [ ] Explicar con claridad el papel de RD (unicidad) frente a Route Target (política import/export).
- [ ] Describir la separación Underlay/Overlay tanto en DMVPN (mGRE + NHRP) como en SD-Access (LISP + VXLAN).
- [ ] Validar el aislamiento y Route Leaking con `show ip route vrf <NOMBRE>` y `ping vrf <NOMBRE>`.

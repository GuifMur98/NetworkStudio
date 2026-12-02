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

Las redes empresariales modernas virtualizan tanto la tabla de ruteo (**VRF**) como la propia topología WAN (**DMVPN / SD-WAN**) y campus (**LISP + VXLAN**) sobre una base física IP simple (**Underlay**).

## 1. VRF-Lite y Route Leaking Local

```cisco
vrf definition CLIENTE_A
 rd 65100:10
 address-family ipv4
  route-target export 65100:10
  route-target import 65100:10
  route-target import 65100:99
!
interface GigabitEthernet0/1.10
 encapsulation dot1Q 10
 vrf forwarding CLIENTE_A
 ip address 10.10.10.1 255.255.255.0
```

*(Recuerda: al aplicar `vrf forwarding`, IOS borra la IP anterior de la interfaz por seguridad; asígnala siempre después).*

## 2. Arquitectura DMVPN (mGRE + NHRP + IPsec)

- **Phase 1:** tráfico Spoke-to-Spoke pasa siempre por el Hub (túneles P2P en Spokes).
- **Phase 2:** Spokes forman túneles directos dinámicos mGRE consultando NHRP; no soporta sumarización en Hub.
- **Phase 3:** añade `ip nhrp redirect` en Hub e `ip nhrp shortcut` en Spokes permitiendo **sumarización en Hub y túneles directos óptimos**.

## Errores comunes

- Configurar la dirección IP *antes* que `vrf forwarding <NOMBRE>`, provocando que desaparezca de la interfaz.
- Olvidar `ip nhrp network-id` coincidente entre Hub y Spokes en DMVPN.

## Checklist antes de avanzar

- [ ] Usar `ping vrf <NOMBRE>` y `show ip route vrf <NOMBRE>` para verificar aislamiento.
- [ ] Diferenciar RD (unicidad) de Route Target (política import/export).
- [ ] Explicar LISP (Control Plane) frente a VXLAN (Data Plane UDP 4789).

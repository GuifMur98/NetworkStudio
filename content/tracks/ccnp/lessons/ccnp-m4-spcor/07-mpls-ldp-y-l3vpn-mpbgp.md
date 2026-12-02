---
title: "Service Provider Core: MPLS Label Switching (LDP) y L3VPN sobre MP-BGP"
order: 7
duration: 55
objectives:
  - "Explicar el plano de datos MPLS (Push, Swap, Pop y Penultimate Hop Popping — PHP) en routers P y PE."
  - "Configurar LDP (UDP/TCP 646) alineado con Loopbacks /32 anunciadas vía IGP (OSPF/IS-IS)."
  - "Construir MPLS L3VPN aislando clientes mediante VRFs, Route Distinguishers (RD), Route Targets (RT) y VPNv4 MP-BGP."
examTopics: ["SPCOR-1.1", "SPCOR-4.1"]
lab: "ccnp-25-mpls-l3vpn-mpbgp"
quiz:
  - q: "En una red MPLS L3VPN típica (CE1 - PE1 - P - PE2 - CE2), ¿cuántas etiquetas MPLS apila el paquete cuando cruza el router central P?"
    options:
      - "2 etiquetas: externa de transporte (LDP/IGP hacia PE2) e interna de servicio VPN (anunciada por MP-BGP VPNv4)"
      - "Ninguna etiqueta; P consulta directamente las rutas privadas del cliente"
      - "Siempre 5 etiquetas VLAN 802.1Q"
      - "Solo 1 etiqueta por cada hop físico"
    answer: 0
    explain: "El router P solo conmuta por la etiqueta externa (BGP-free core) sin conocer ninguna ruta de clientes; la etiqueta interna identifica la VRF destino en PE2."
  - q: "¿Qué operación realiza el último router P antes de entregar el paquete al router PE destino cuando está activo Penultimate Hop Popping (PHP)?"
    options:
      - "POP de la etiqueta externa (Implicit Null / etiqueta 3) para que PE2 reciba directamente la etiqueta VPN y ahorre un doble lookup"
      - "Agrega 2 etiquetas adicionales"
      - "Descarta todos los paquetes UDP"
      - "Reinicia la sesión LDP"
    answer: 0
    explain: "PHP elimina la etiqueta de transporte un salto antes del PE destino evitando que el PE tenga que consultar LFIB dos veces."
  - q: "¿Qué requisito de máscara en las interfaces Loopback del IGP exige MPLS L3VPN para que LDP no rompa las LSP end-to-end?"
    options:
      - "Usar /32 en las Loopbacks de PE (o 'ip ospf network point-to-point' si en OSPF la loopback se anuncia diferente) para coincidir con el next-hop BGP"
      - "Usar siempre /8 en todas las interfaces"
      - "Desactivar CEF en todos los routers"
      - "Usar únicamente RIPv1"
    answer: 0
    explain: "Si OSPF anuncia una Loopback como /32 stub mientras LDP espera /24 (o viceversa), las etiquetas no enlazan con el next-hop VPNv4 provocando blackhole."
  - q: "¿Qué protocolo TCP/UDP utiliza LDP para descubrir vecinos y establecer sesiones de distribución de etiquetas?"
    options:
      - "UDP 646 (Discovery Hello multicast 224.0.0.2) y TCP 646 (Session)"
      - "TCP 179 únicamente"
      - "UDP 520"
      - "IP Protocol 89"
    answer: 0
    explain: "LDP descubre pares con Hellos UDP 646 hacia 224.0.0.2 y establece sesión TCP 646 entre sus Transport Addresses (LDP Router-ID)."
---
## Para qué sirve este tema

Los grandes operadores de telecomunicaciones (**Service Providers**) nunca inyectan tablas BGP de miles de clientes en los routers del núcleo (`P`). En su lugar utilizan **MPLS L3VPN**: el núcleo es completamente **BGP-free** y conmuta paquetes a velocidad de línea mediante dos etiquetas apiladas.

## 1. Plano de Control vs Plano de Datos en MPLS L3VPN

| Componente | Protocolo | Qué Distribuye |
| :--- | :--- | :--- |
| **Underlay Reachability** | OSPF / IS-IS | Rutas `/32` de las Loopbacks entre `P` y `PE` |
| **Etiqueta Externa (Transporte)** | **LDP** (o Segment Routing) | Etiquetas punto-a-punto hasta cada `PE` |
| **Etiqueta Interna (Servicio VPN)** | **MP-BGP (`vpnv4`)** | Prefijos `RD:Prefijo`, `Route Targets` y etiqueta de VRF |

```cisco
! En routers P y PE:
ip cef
mpls ip
mpls label protocol ldp
!
interface GigabitEthernet0/0
 mpls ip
```

## 2. Verificación LFIB y VPNv4

```cisco
PE1# show mpls ldp neighbor
PE1# show mpls forwarding-table
PE1# show bgp vpnv4 unicast all summary
```

## Errores comunes

- Olvidar `ip cef` habilitado (sin CEF, MPLS no genera ni conmuta etiquetas).
- Usar `Loopback0` con `/24` en OSPF sin `ip ospf network point-to-point`: OSPF la anunciará como `/32`, rompiendo la asignación de etiquetas con LDP.
- Olvidar activar `send-community extended` entre vecinos `vpnv4` (sin Extended Communities se pierden los Route Targets).

## Checklist antes de avanzar

- [ ] Trazar qué etiqueta quita, cambia o agrega cada nodo (Ingress PE = Push 2, P = Swap externa / PHP Pop, Egress PE = Pop interna).
- [ ] Verificar sesiones LDP UP (`show mpls ldp neighbor`) y adyacencias `vpnv4`.
- [ ] Diagnosticar blackholes causados por mismatch de máscara Loopback `/32`.

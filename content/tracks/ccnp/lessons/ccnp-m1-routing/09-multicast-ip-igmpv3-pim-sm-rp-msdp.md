---
title: "Multicast Empresarial: IGMPv2/v3, PIM Sparse Mode, RP y MSDP"
order: 9
duration: 50
objectives:
  - "Diferenciar árboles compartidos (*,G) frente a árboles por origen (S,G) y la comprobación RPF contra bucles multicast."
  - "Desplegar PIM Sparse Mode con Static RP, Auto-RP, BSR e Anycast-RP mediante MSDP entre dominios."
examTopics: ["ENCOR-1.4", "SPCOR-2.2"]
lab: "ccnp-41-multicast-pim-sm-rp"
quiz:
  - q: "¿Qué verificación realiza un router PIM antes de aceptar un paquete multicast en una interfaz entrante?"
    options:
      - "Reverse Path Forwarding (RPF check) contra la tabla de enrutamiento unicast"
      - "Búsqueda en tabla ARP inversa"
      - "Inspección de campo Window Size TCP"
      - "Cálculo de costo STP en la VLAN"
    answer: 0
    explain: "RPF asegura que el paquete llegue por la interfaz óptima hacia el origen S o hacia el RP, previniendo bucles multicast."
  - q: "¿Qué mensajes IGMP envía un host en IGMPv3 para recibir tráfico únicamente de una fuente específica (SSM)?"
    options:
      - "Membership Report con modo INCLUDE (S,G)"
      - "General Query universal"
      - "PIM Register-Stop"
      - "OSPF LSA Type 4"
    answer: 0
    explain: "IGMPv3 permite Source-Specific Multicast (232.0.0.0/8) mediante filtros INCLUDE/EXCLUDE sin requerir RP."
  - q: "¿Qué par de protocolos resuelven la redundancia de Rendezvous Point en Anycast-RP clásico IPv4?"
    options:
      - "Múltiples RPs compartiendo la misma IP /32 sincronizados por MSDP"
      - "HSRP en interfaces loopback"
      - "LACP Port-Channel entre routers L3"
      - "DNS Round Robin"
    answer: 0
    explain: "Anycast-RP configura la misma IP loopback en dos RPs y utiliza MSDP (TCP 639) para intercambiar mensajes SA (Source Active)."
  - q: "¿Qué dirección IP usan las interfaces multicast para enviar mensajes PIM Hello hacia vecinos en el mismo segmento?"
    options:
      - "224.0.0.13 (All-PIM-Routers)"
      - "224.0.0.5"
      - "224.0.0.2"
      - "239.255.255.250"
    answer: 0
    explain: "PIMv2 intercambia paquetes Hello periódicos hacia 224.0.0.13 con protocolo IP número 103."
---
## Arquitectura Multicast en ENCOR & SPCOR

El tráfico multicast transmite un único flujo hacia múltiples receptores inscritos sin duplicar ancho de banda en el backbone.

| Componente | Rango / Protocolo | Función |
| :--- | :--- | :--- |
| **ASM (Any-Source)** | `224.0.0.0 – 239.255.255.255` | Usa PIM-SM con **Rendezvous Point (RP)** para unir receptores `(*,G)` con emisores `(S,G)`. |
| **SSM (Source-Specific)** | `232.0.0.0/8` + IGMPv3 | El cliente se une directamente al árbol `(S,G)` sin necesidad de RP ni MSDP. |
| **Administratively Scoped** | `239.0.0.0/8` | Equivale a direccionamiento privado multicast interno corporativo. |

### Configuración PIM-SM en Cisco IOS
```cisco
ip multicast-routing
interface Loopback0
 ip address 10.255.0.1 255.255.255.255
 ip pim sparse-mode
interface GigabitEthernet0/0
 ip pim sparse-mode
ip pim rp-address 10.255.0.1
```

### Verificación Clave
- `show ip pim neighbor`: confirma adyacencias multicast activas.
- `show ip mroute`: muestra entradas `(*,G)` y `(S,G)` junto con RPF neighbor y lista de interfaces salientes (OIL).

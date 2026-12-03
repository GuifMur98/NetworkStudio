---
title: "IPv6 Avanzado: NAT64 Stateless/Stateful, NPTv6 y 6VPE"
order: 10
duration: 45
objectives:
  - "Comprender la traducción de protocolos IPv6-a-IPv4 mediante NAT64 Stateful usando el prefijo 64:ff9b::/96."
  - "Diferenciar 6PE y 6VPE sobre núcleo MPLS IPv4 usando MP-BGP labeled-unicast."
examTopics: ["ENCOR-1.3", "SPCOR-2.1"]
lab: "ccnp-47-ipv6-6vpe-mpbgp"
quiz:
  - q: "¿Qué prefijo bien conocido (RFC 6052) reserva IANA para embeber direcciones IPv4 dentro de IPv6 en NAT64?"
    options:
      - "64:ff9b::/96"
      - "fe80::/10"
      - "ff02::/16"
      - "fc00::/7"
    answer: 0
    explain: "El prefijo 64:ff9b::/96 permite mapear cualquier IPv4 pública en los últimos 32 bits de una dirección IPv6."
  - q: "¿Qué característica distingue 6VPE frente a 6PE en redes MPLS Service Provider?"
    options:
      - "6VPE transporta prefijos IPv6 aislados por VRF cliente usando RD/RT VPNv6"
      - "6VPE reemplaza MPLS por RIPng"
      - "6PE requiere habilitar IPv6 en todos los routers P del core"
      - "6VPE solo opera sobre Frame Relay"
    answer: 0
    explain: "Tanto 6PE como 6VPE mantienen el núcleo P exclusivamente en IPv4 MPLS, pero 6VPE añade segmentación por VRF usando AFI 2 / SAFI 128."
  - q: "¿Qué protocolo acompaña habitualmente a NAT64 para permitir que clientes IPv6-only resuelvan registros A IPv4 como registros sintéticos AAAA?"
    options:
      - "DNS64"
      - "OSPFv3"
      - "TACACS+"
      - "HSRP"
    answer: 0
    explain: "DNS64 sintetiza respuestas AAAA prefijando 64:ff9b::/96 cuando el servidor destino solo dispone de registro A IPv4."
  - q: "¿Cuál es el objetivo de NPTv6 (Network Prefix Translation IPv6)?"
    options:
      - "Traducir sin estado (1:1) un prefijo interno ULA a un prefijo global manteniendo intacto el Interface ID"
      - "Hacer sobrecarga PAT de 1000 usuarios detrás de una sola IPv4"
      - "Cifrar encabezados IPsec AH"
      - "Asignar direcciones Anycast dinámicas"
    answer: 0
    explain: "NPTv6 preserva el formato extremo a extremo mediante traducción 1:1 stateless entre prefijos /48 o /64."
---
## Coexistencia IPv6 Empresarial y de Operador (6PE / 6VPE)

En redes de transición hacia IPv6-only, los ingenieros CCNP combinan mecanismos de traducción (**NAT64/DNS64**) y transporte sobre backbones MPLS IPv4 sin actualizar los routers P (**6PE/6VPE**).

### NAT64 Stateful en Cisco IOS XE
```cisco
nat64 prefix stateful 64:ff9b::/96
interface GigabitEthernet0/0
 nat64 enable
interface GigabitEthernet0/1
 nat64 enable
nat64 v4 pool POOL-NAT64 203.0.113.10 203.0.113.20
nat64 v6v4 list ACL-V6 pool POOL-NAT64 overload
```

### Transporte MP-BGP 6VPE (PE-to-PE)
En **6VPE**, los PE intercambian rutas `vpnv6 unicast` con `next-hop ::FFFF:<IPv4_Loopback>` asociando etiqueta de servicio + etiqueta de transporte LDP del núcleo IPv4.

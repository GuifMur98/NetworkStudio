---
title: "CCNA 03 · Manual de Diagnóstico y Troubleshooting (Capa 1 a Capa 7)"
order: 7
category: "Cisco CCNA"
description: "Metodología estructurada Bottom-Up y Divide-and-Conquer para resolver incidencias reales: fallo de enlace físico, VLAN/Trunk, STP, OSPF atascado, NAT, DHCP y ACLs."
readTimeMinutes: 35
---

# Manual Técnico: Troubleshooting Sistemático en Redes Cisco

## 1. Metodologías de Resolución de Fallos

1. **Bottom-Up**: Empieza verificando Capa 1 (`up/up` físico, cableado, duplex) → Capa 2 (VLAN, trunk, MAC table) → Capa 3 (IP, máscara, ruta, ARP) → Capa 4–7 (ACLs, NAT, puertos TCP/UDP, DNS).
2. **Divide-and-Conquer**: Empieza en Capa 3 con `ping` o `traceroute` desde el host o punto intermedio para aislar rápidamente si el fallo está por debajo o por encima de la capa de red.

---

## 2. Playbooks Rápidos de Diagnóstico por Síntoma

### Síntoma A: Interfaz `up/down` o `down/down` o `err-disabled`
- `up/down` en Ethernet/Serial: problema de encapsulación o falta de keepalive.
- `administratively down`: falta ejecutar `no shutdown`.
- `err-disabled`: disparado por **Port Security** o **BPDU Guard**. Verifica con `show interfaces status err-disabled`; corrige la causa física y reactiva con `shutdown` seguido de `no shutdown`.

### Síntoma B: Hosts en la misma VLAN no se comunican entre switches
1. Comprobar que la VLAN existe en la base local (`show vlan brief`) en **ambos** switches.
2. Verificar enlace troncal (`show interfaces trunk`): ¿la VLAN está permitida (`allowed`) y activa (`forwarding`)?
3. Verificar **Native VLAN Mismatch**: ambos lados del trunk deben compartir la misma VLAN nativa.

### Síntoma C: Vecindad OSPF no llega a estado `FULL`
- **No aparece en `show ip ospf neighbor`**: Falta sentencia `network`, área incorrecta, interfaz configurada como `passive-interface`, o ACL bloqueando protocolo IP 89 / multicast `224.0.0.5`.
- **Atascado en `INIT`**: Conectividad unidireccional (ACLs bloqueando retorno).
- **Atascado en `2-WAY`**: Normal únicamente entre dos routers `DROTHER` en redes multiacceso.
- **Atascado en `EXSTART / EXCHANGE`**: **MTU Mismatch** entre las interfaces de ambos routers (solución: igualar `ip mtu 1500` o `ip ospf mtu-ignore`).

### Síntoma D: NAT / PAT no traduce tráfico hacia Internet
1. ¿Están declaradas `ip nat inside` en la LAN e `ip nat outside` en la WAN?
2. ¿La ACL referenciada hace `permit` de la subred origen exacta?
3. ¿Existe ruta hacia el destino en la tabla de enrutamiento?
4. Comprobar en vivo con `show ip nat translations` y `debug ip nat`.

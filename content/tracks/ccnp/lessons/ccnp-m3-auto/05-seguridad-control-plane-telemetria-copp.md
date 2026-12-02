---
title: "Control Plane Policing (CoPP), RBAC CLI, NetFlow Flexible y SPAN/ERSPAN"
order: 5
duration: 45
objectives:
  - "Proteger la CPU del router frente a ataques DoS con políticas CoPP diferenciando BGP/OSPF de tráfico desconocido."
  - "Implementar acceso administrativo granular mediante Role-Based CLI Access Views."
  - "Configurar espejo de tráfico con SPAN, RSPAN y ERSPAN para inspección forense remota."
examTopics: ["ENCOR-4.1", "ENCOR-5.1"]
lab: "ccnp-40-copp-urpf-bgp-hardening"
quiz:
  - q: "En el diseño de CoPP (Control Plane Policing), ¿qué debe ocurrir con protocolos de enrutamiento legítimos como BGP/OSPF frente a tráfico ICMP o desconocido dirigido al router?"
    options:
      - "BGP/OSPF tienen clases dedicadas con tasa garantizada/permitida antes que una clase restrictiva para ICMP/undesirable o default"
      - "Todo tráfico hacia el router se bloquea por igual"
      - "CoPP solo filtra tráfico en tránsito entre hosts"
      - "OSPF siempre va en la última clase con drop"
    answer: 0
    explain: "Si limitas todo el control-plane sin separar clases críticas, una inundación ICMP podría tirar adyacencias BGP/OSPF."
  - q: "¿Qué variante de SPAN encapsula tramas reflejadas dentro de paquetes IP/GRE para enviarlas a través de una red L3 hacia un analizador remoto?"
    options:
      - "ERSPAN (Encapsulated Remote SPAN)"
      - "Local SPAN"
      - "RSPAN VLAN-only"
      - "Private VLAN"
    answer: 0
    explain: "Local SPAN y RSPAN operan dentro de switches L2/trunks; ERSPAN cruza dominios enrutados L3 vía túneles GRE."
  - q: "¿Qué requisito previo exige habilitar Role-Based CLI Views ('parser view') en Cisco IOS?"
    options:
      - "Habilitar AAA ('aaa new-model') y autenticarse primero en la vista root ('enable view')"
      - "Borrar la startup-config"
      - "Configurar MPLS LDP"
      - "Desactivar SSH"
    answer: 0
    explain: "Las vistas CLI se crean únicamente desde la root view ('enable view') tras activar aaa new-model."
  - q: "¿Qué ventaja aporta Flexible NetFlow (FNF) respecto a NetFlow v5 clásico?"
    options:
      - "Soporta IPv6, VLAN, campos personalizados mediante flow record definidos por usuario y exportación NetFlow v9/IPFIX"
      - "Solo monitoriza IPv4 ICMP"
      - "Sustituye al switch L2"
      - "Guarda PCAPs completos en flash"
    answer: 0
    explain: "FNF separa Flow Record, Flow Exporter y Flow Monitor permitiendo elegir exactamente qué campos IPv4/IPv6/L2 exportar."
---
## Para qué sirve este tema

En equipos Core/Edge, cada paquete dirigido a la propia IP del router sube del ASIC de hardware a la **CPU principal**. Sin **CoPP** ni visibilidad (**SPAN / NetFlow**), un ataque DoS moderado o falta de telemetría paralizan todo el dominio de red.

## 1. Control Plane Policing (CoPP) Estratificado

```cisco
ip access-list extended ACL_ROUTING_CTRL
 permit tcp any eq bgp any
 permit ospf any any
!
class-map match-all CM_CTRL_ROUTING
 match access-group name ACL_ROUTING_CTRL
!
policy-map PM_COPP
 class CM_CTRL_ROUTING
  police 512000 16000 conform-action transmit exceed-action transmit
 class class-default
  police 64000 8000 conform-action transmit exceed-action drop
!
control-plane
 service-policy input PM_COPP
```

## 2. Comparativa SPAN vs RSPAN vs ERSPAN

| Modalidad | Alcance | Transporte |
| :--- | :--- | :--- |
| **SPAN (Local)** | Mismo switch | Copia de puerto/VLAN a puerto destino local |
| **RSPAN** | Múltiples switches L2 | VLAN dedicada `remote-span` por troncales 802.1Q |
| **ERSPAN** | Entre sedes por L3/WAN | Encapsulación **GRE** hacia IP del sensor Wireshark |

## Errores comunes

- Configurar `police` con `exceed-action drop` demasiado bajo en la clase `CM_CTRL_ROUTING`, rompiendo sesiones BGP/OSPF.
- Usar una VLAN normal en lugar de declararla con `remote-span` en RSPAN (provocando flooding inesperado).

## Checklist antes de avanzar

- [ ] Auditar estadísticas CoPP con `show policy-map control-plane`.
- [ ] Diferenciar `Local SPAN`, `RSPAN` y `ERSPAN (GRE)`.
- [ ] Estructurar un monitor Flexible NetFlow (`flow record` + `flow exporter` + `flow monitor`).

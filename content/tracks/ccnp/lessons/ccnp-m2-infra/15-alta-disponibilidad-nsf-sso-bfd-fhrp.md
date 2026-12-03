---
title: "Alta Disponibilidad CCNP: NSF/SSO, BFD, StackWise y Tuning FHRP"
order: 15
duration: 40
objectives:
  - "Diferenciar Stateful Switchover (SSO) y Nonstop Forwarding (NSF) en plataformas modulares o StackWise."
  - "Configurar BFD (Bidirectional Forwarding Detection) en milisegundos junto con OSPF, BGP y HSRP/VRRP."
examTopics: ["ENCOR-2.5", "SPCOR-1.3"]
lab: "ccnp-32-bfd-fast-convergence"
quiz:
  - q: "¿Qué permite Nonstop Forwarding (NSF) durante una conmutación de supervisora SSO mientras los protocolos reconstruyen adyacencias?"
    options:
      - "Que el plano de datos siga reenviando paquetes usando la tabla FIB/CEF previa sin caída de enlaces"
      - "Aumentar la velocidad de los ventiladores"
      - "Reiniciar todos los puertos cada 30 segundos"
      - "Deshabilitar BGP completamente"
    answer: 0
    explain: "NSF (Graceful Restart) coordina con vecinos para mantener las rutas activas en hardware durante el failover SSO del procesador."
  - q: "¿En qué capa funciona BFD y qué tiempo típico de detección logra frente a timers Hello/Dead tradicionales?"
    options:
      - "Independiente del protocolo de enrutamiento en plano de datos con detección en 150 ms o menos (ej. 50ms x 3)"
      - "Cada 180 segundos únicamente en BGP"
      - "Solo sobre enlaces Serial Frame Relay"
      - "Capa 7 HTTP REST"
    answer: 0
    explain: "BFD descarga la detección de falla de enlace del CPU de control permitiendo caídas sub-segundo compartidas por OSPF, EIGRP, BGP e IP estática."
  - q: "¿Qué rango válido de prioridad permite HSRP/VRRP y cuál es el valor por defecto?"
    options:
      - "0–255, valor por defecto 100"
      - "1–4094, por defecto 1"
      - "0–65535, por defecto 32768"
      - "1–15, por defecto 1"
    answer: 0
    explain: "Tanto HSRP como VRRP usan prioridad 100 por defecto (mayor gana elección de Active/Master)."
  - q: "¿Qué protocolo permite balancear carga automáticamente asignando múltiples MACs virtuales para una sola IP virtual?"
    options:
      - "GLBP (Gateway Load Balancing Protocol)"
      - "HSRPv1 sin tracking"
      - "VTP"
      - "DTP"
    answer: 0
    explain: "GLBP elige un AVG que responde peticiones ARP repartiendo distintas MAC virtuales entre los AVFs para aprovechar ambos uplinks."
---
## Redundancia de Plano de Control, Datos y Gateway

| Tecnología | Objetivo | Tiempo Típico Failover |
| :--- | :--- | :--- |
| **SSO + NSF** | Conmutación de supervisora/Stack sin perder reenvío CEF | `< 1 segundo` |
| **BFD** | Detección uniforme L2/L3 independiente de protocolo | `50ms × 3 = 150ms` |
| **HSRP / VRRP / GLBP** | Redundancia de Default Gateway con Object Tracking | `< 1s con msec timers / BFD` |

```cisco
interface GigabitEthernet0/0
 bfd interval 100 min_rx 100 multiplier 3
router ospf 1
 bfd all-interfaces
```

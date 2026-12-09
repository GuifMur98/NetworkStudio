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
## Para qué sirve este tema

En el núcleo de un campus o en el borde de un proveedor de servicios, una interrupción de dos segundos provoca cortes de llamadas VoIP y caída de sesiones críticas. La alta disponibilidad moderna en CCNP ENCOR y SPCOR integra tres capas complementarias: redundancia de supervisora o chasis virtual con **SSO + NSF** y **StackWise**, detección de fallos en milisegundos independiente de protocolo con **BFD**, y conmutación determinista del gateway mediante **HSRP, VRRP y GLBP**.

## Redundancia de chasis (SSO + NSF) y BFD sub-segundo

En switches modulares con doble supervisora o sistemas **StackWise / StackWise Virtual**, **SSO (Stateful Switchover)** mantiene la supervisora *Standby* sincronizada en tiempo real con la activa en estado de Capa 2, interfaces, LACP y tabla MAC, asumiendo el control en menos de un segundo tras un fallo.

Sin embargo, SSO no sincroniza las tablas dinámicas L3 (OSPF/IS-IS/BGP). Para evitar que el reinicio del plano de control vacíe la tabla de reenvío hardware (**FIB/CEF**), se combina SSO con **NSF (Nonstop Forwarding)** o **Graceful Restart**: el router **NSF-capable** negocia soporte **NSF-aware** con sus vecinos para que mantengan activas sus rutas mientras la nueva supervisora sigue reenviando tráfico por el hardware ASIC y reconstruye las adyacencias L3.

Por su parte, **BFD (Bidirectional Forwarding Detection)** envía paquetes UDP ligeros (`3784`/`3785`) en el plano de datos cada `50–100 ms` con multiplicador `3`, detectando cortes en **150–300 ms** incluso a través de switches L2 intermedios. Una sola sesión BFD por vecino notifica simultáneamente a OSPF, BGP, EIGRP y HSRP.

## Tuning de FHRP: HSRP, VRRP y GLBP

Los protocolos **FHRP** ofrecen una IP virtual y MAC virtual compartidas como *default gateway* redundante en la subred de usuarios:

| Protocolo | Estándar / Elección | MAC Virtual | Temporizadores / Tuning | Balanceo de carga |
| :--- | :--- | :--- | :--- | :--- |
| **HSRPv2** | Cisco; prioridad `0–255` (defecto `100`), mayor gana | `0000.0C9F.FXXX` (grupo `0–4095`) | `3s / 10s`; tuning `msec 250 750` o BFD | Activo/Standby por grupo |
| **VRRPv3** | **RFC 5798** (IPv4/IPv6); prioridad `1–254` (defecto `100`) | `0000.5E00.01XX` (v4) / `02XX` (v6) | `1s / ~3.6s`; tuning `msec 200` | Master/Backup (acepta IP real como VIP) |
| **GLBP** | Cisco; elige un **AVG** y hasta 4 **AVF** | `0007.B400.XXYY` (una por AVF) | `3s / 10s`; tuning `msec` | **Sí, automático** en una sola VLAN (round-robin/weighted) |

Para conmutar el gateway cuando cae el enlace WAN ascendente, se enlaza **IP SLA / Enhanced Object Tracking** (`track 10 interface ... line-protocol`) con `preempt` y un decremento de prioridad superior a la diferencia entre el router activo y el respaldo.

## Configuración y verificación en Cisco IOS-XE

```text
! --- 1. SSO + NSF + BFD ---
redundancy
 mode sso
!
router ospf 1
 nsf cisco
 bfd all-interfaces
!
router bgp 65100
 bgp graceful-restart
!
! --- 2. Tracking WAN + BFD + HSRP Tuning ---
track 10 interface GigabitEthernet0/1 line-protocol
!
interface Vlan10
 ip address 10.10.10.2 255.255.255.0
 bfd interval 100 min_rx 100 multiplier 3
 standby version 2
 standby 10 ip 10.10.10.1
 standby 10 timers msec 250 msec 750
 standby 10 priority 110
 standby 10 preempt delay minimum 30
 standby 10 track 10 decrement 20
```

Comandos para validar la sincronización SSO, el estado NSF, las sesiones BFD y el failover HSRP:

```text
CORE-SW1# show redundancy states
CORE-SW1# show ip ospf nsf
CORE-SW1# show bfd neighbors details
CORE-SW1# show standby brief
CORE-SW1# show track 10
```

## Modos Operativos de BFD y StackWise Virtual (DAD)

El protocolo **BFD (RFC 5880 / 5881)** soporta dos modos principales de operación según la capacidad del plano de datos:
1. **Asynchronous Mode (UDP `3784`):** Ambos routers vecinos se envían periódicamente paquetes de control BFD al intervalo negociado; si el vecino deja de recibir `multiplier` paquetes consecutivos (ej. `3 × 100 ms = 300 ms`), declara la caída del enlace.
2. **Echo Mode (UDP `3785`):** Un router transmite tramas BFD Echo dirigidas a su propia IP, y el router vecino las devuelve inmediatamente en capa de reenvío hardware sin procesarlas en CPU, permitiendo frecuencias de detección aún más agresivas con mínimo overhead de procesador.

### StackWise Virtual y Dual-Active Detection (DAD)
En switches de núcleo Catalyst 9400/9500/9600 agrupados mediante **StackWise Virtual** (dos chasis físicos operando como un único switch lógico con un único plano de control SSO), los enlaces virtuales de control se denominan **SVL (StackWise Virtual Link)**. Si todos los enlaces SVL se cortan simultáneamente, ambos switches podrían quedar activos a la vez (**Split-Brain / Dual-Active**), duplicando direcciones IP y MAC en toda la red. Para evitarlo, se configura **Dual-Active Detection (DAD)** mediante enlace directo dedicado o **Enhanced PAgP** sobre un Port-Channel hacia switches vecinos: el antiguo Active desactiva automáticamente todos sus puertos de datos (*recovery mode*) hasta restaurar el SVL.

### Ejemplo Real de Verificación `show bfd neighbors details`
```text
CORE-SW1# show bfd neighbors details
IPv4 Sessions
NeighAddr        LD/RD         RH/RS     State     Int
10.10.10.3       4097/4098     Up        Up        Vlan10
Session state is UP and using echo function with 100 ms interval.
Local Diag: 0, Demand mode: 0, Poll bit: 0
MinTxInt: 100000, MinRxInt: 100000, Multiplier: 3
Registered protocols: OSPF BGP HSRP
```
Observa la línea `Registered protocols: OSPF BGP HSRP`: una sola sesión BFD protege simultáneamente múltiples protocolos de control sin multiplicar tráfico de keepalives.

## Errores comunes

- Activar **NSF** en el router modular olvidando que sus vecinos deben soportar al menos modo **NSF-aware**: sin soporte vecino, las adyacencias caerán al conmutar la supervisora.
- Configurar `standby preempt` sin `preempt delay minimum`: al recuperarse tras un reinicio, el router retoma el tráfico antes de que BGP u OSPF terminen de poblar la RIB, creando un *blackhole* temporal.
- Usar un `decrement` igual o menor que la diferencia de prioridad entre Active (`110`) y Standby (`100`): un empate en `100` mantiene al router degradado como Active.
- Configurar timers `msec` muy bajos en plataformas virtuales con carga alta de CPU sin BFD, provocando estados *dual-active*.

## Checklist antes de avanzar

- [ ] Explicar cómo **SSO** protege Capa 2 y cómo **NSF (Graceful Restart)** preserva CEF en Capa 3 durante un failover.
- [ ] Distinguir el rol **NSF-capable** del rol **NSF-aware** en los routers vecinos.
- [ ] Dimensionar prioridades, `preempt delay` y decrementos `track` en HSRP, VRRP y GLBP.
- [ ] Auditar redundancia con `show redundancy states`, `show bfd neighbors` y `show standby brief`.

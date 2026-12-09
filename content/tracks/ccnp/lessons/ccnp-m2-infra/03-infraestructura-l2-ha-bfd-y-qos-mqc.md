---
title: "Infraestructura Avanzada: MST, BFD Sub-Segundo y QoS MQC"
order: 3
duration: 50
objectives:
  - "Escalar múltiples VLANs en pocos árboles de convergencia con MSTP (802.1s)."
  - "Acelerar detección de caída de enlaces a milisegundos con BFD sobre OSPF y BGP."
  - "Implementar QoS Modular (MQC: class-map, policy-map, service-policy) con LLQ y CBWFQ."
examTopics: ["ENCOR-1.2", "ENCOR-2.2", "SPCOR-3.1"]
lab: "ccnp-11-qos-mqc-dscp"
quiz:
  - q: "¿Qué ventaja aporta Multiple Spanning Tree (MST / 802.1s) frente a Rapid-PVST+ cuando hay 200 VLANs en un campus?"
    options:
      - "Mapea cientos de VLANs en solo 2–4 instancias STP independientes reduciendo drásticamente CPU y tramas BPDU"
      - "Elimina por completo las direcciones MAC"
      - "Reemplaza VLANs 802.1Q por BGP"
      - "Permite bucles sin bloqueo en puertos de acceso"
    answer: 0
    explain: "Rapid-PVST+ corre una instancia STP por cada VLAN; MST agrupa bloques de VLANs por instancia lógica optimizando convergencia y recursos."
  - q: "¿Qué problema resuelve Bidirectional Forwarding Detection (BFD) integrado con OSPF/BGP/EIGRP?"
    options:
      - "Detecta fallos físicos o de plano de datos entre vecinos en ~150 ms sin esperar timers de protocolo de segundos/minutos"
      - "Cifra paquetes BGP con AES-256"
      - "Reemplaza a DHCP Relay"
      - "Comprime cabeceras HTTP"
    answer: 0
    explain: "BFD envía sondas ultraligeras independientes de protocolo cada ~50 ms; cuando falla notifica al instante a OSPF/BGP para converger."
  - q: "En QoS MQC sobre Cisco IOS, ¿qué acción asigna cola de prioridad estricta de baja latencia (LLQ) para tráfico VoIP EF?"
    options:
      - "priority percent <X> (o priority <kbps>) dentro del class-map en policy-map"
      - "shape average <bps>"
      - "fair-queue sin clase"
      - "random-detect dscp-based"
    answer: 0
    explain: "'priority' habilita Low Latency Queueing (LLQ) atendiendo paquetes de voz/vídeo antes que el resto de colas CBWFQ."
  - q: "¿En qué se diferencia Traffic Shaping frente a Traffic Policing en fronteras WAN?"
    options:
      - "Shaping almacena en buffer el exceso suavizando ráfagas (solo outbound); Policing descarta o remarca el exceso inmediatamente (in/out)"
      - "Policing añade latencia artificial sin descartar jamás"
      - "Shaping descarta todo paquete TCP SYN"
      - "Son exactamente idénticos"
    answer: 0
    explain: "Shaping retiene tráfico en cola para ajustarse al CIR contratado sin pérdidas; Policing recorta picos mediante descartes o remarking DSCP."
---
## Para qué sirve este tema

En un campus con cientos de VLANs y enlaces WAN de capacidad limitada, una mala configuración de Capa 2 o de colas de salida degrada el negocio de inmediato: Rapid-PVST+ consume CPU innecesaria recalculando cientos de árboles idénticos, los temporizadores nativos de OSPF o BGP tardan decenas de segundos en detectar un fallo silencioso en fibra intermedia, y la congestión provoca *jitter* y cortes en llamadas VoIP. **MSTP (IEEE 802.1s)**, **LACP (IEEE 802.3ad)**, **BFD** y **QoS MQC** forman la base de disponibilidad y rendimiento predecible en ENCOR y SPCOR.

## Escalabilidad L2 con MSTP, LACP y BFD sub-segundo

Mientras **Rapid-PVST+** crea una instancia STP independiente por cada VLAN, **Multiple Spanning Tree Protocol (MST / 802.1s)** mapea bloques completos de VLANs hacia unas pocas **MST Instances (MSTI)** —por ejemplo, `MST 1` para VLANs pares y `MST 2` para impares— logrando balanceo de carga L2 con mínimo consumo de CPU. Para que dos switches formen parte de la misma **Región MST**, tres atributos deben coincidir bit a bit: **Region Name**, **Revision Number** y la **tabla de mapeo VLAN a instancia** (si cualquiera difiere, solo interactúan sobre la instancia común `MST 0 / CIST`). Sobre esos enlaces troncales se agrupa ancho de banda con **EtherChannel LACP (802.3ad)** usando modos `active`/`passive`.

Para protección L3 cuando hay switches L2 intermedios que mantienen la interfaz física `up/up` tras una caída de transporte, **BFD (Bidirectional Forwarding Detection, RFC 5880)** envía sondas UDP ultraligeras (`3784`/`3785`) desde el plano de datos cada `50 ms` con multiplicador `3` (detección en `150 ms`). Al registrarse como clientes, OSPF, EIGRP, BGP o HSRP convergen de inmediato sin esperar sus timers nativos.

## QoS Modular (MQC): clasificación, LLQ, CBWFQ y Shaping

El modelo **Modular QoS CLI (MQC)** estructura cualquier política en tres bloques: `class-map` (clasificación por DSCP/ACL), `policy-map` (tratamiento en cola) y `service-policy` (aplicación en interfaz).

| Mecanismo MQC | Comando en `policy-map` | Sentido | Comportamiento frente a congestión |
| :--- | :--- | :---: | :--- |
| **LLQ (Strict Priority)** | `priority percent <X>` | Outbound | Atiende voz (`EF`) primero con policer implícito para proteger otras colas |
| **CBWFQ** | `bandwidth remaining percent <Y>` | Outbound | Garantiza ancho de banda proporcional durante congestión |
| **WRED** | `random-detect dscp-based` | Outbound | Descarta paquetes TCP anticipadamente evitando sincronización global |
| **Traffic Shaping** | `shape average <bps>` | **Solo Outbound** | Retiene el exceso en buffer suavizando ráfagas hacia el CIR contratado |
| **Traffic Policing** | `police <cir> <bc> exceed-action ...` | In / Out | Descarta o remarca el exceso inmediatamente sin buffer |

## Configuración y verificación en Cisco IOS-XE

En interfaces Ethernet conectadas a un proveedor con CIR limitado (puerto de `1 Gbps` pero contrato de `100 Mbps`), se utiliza **HQoS (Hierarchical QoS)**: la política padre aplica `shape average` al CIR real para activar las colas hijas `priority` y `bandwidth`.

```text
! --- 1. MSTP y EtherChannel LACP ---
spanning-tree mode mst
spanning-tree mst configuration
 name CAMPUS-CORE
 revision 2
 instance 1 vlan 10, 20, 30
 instance 2 vlan 40, 50, 60
!
interface range GigabitEthernet0/1 - 2
 channel-protocol lacp
 channel-group 1 mode active
!
! --- 2. BFD + OSPF ---
interface GigabitEthernet0/0
 ip address 10.1.1.1 255.255.255.252
 bfd interval 50 min_rx 50 multiplier 3
!
router ospf 1
 bfd all-interfaces
!
! --- 3. QoS MQC Jerarquico (Shaping 100M + LLQ/CBWFQ) ---
class-map match-all CM_VOZ
 match dscp ef
class-map match-any CM_APPS_CRITICAS
 match dscp af31 cs3
!
policy-map PM_WAN_COLAS
 class CM_VOZ
  priority percent 20
 class CM_APPS_CRITICAS
  bandwidth remaining percent 40
  random-detect dscp-based
 class class-default
  fair-queue
!
policy-map PM_WAN_SHAPER_100M
 class class-default
  shape average 100000000
  service-policy PM_WAN_COLAS
!
interface GigabitEthernet0/0
 service-policy output PM_WAN_SHAPER_100M
```

Verificación de sesiones BFD activas, colas MQC y configuración de región MST:

```text
R1# show bfd neighbors
IPv4 Sessions
NeighAddr                              LD/RD         RH/RS     State     Int
10.1.1.2                                1/2          Up        Up        Gi0/0
R1# show policy-map interface GigabitEthernet0/0
SW1# show spanning-tree mst configuration
```

## Errores comunes

- Aplicar `priority` y `bandwidth` directamente en una interfaz física de `1 Gbps` cuando el CIR contratado es `100 Mbps`: la interfaz nunca se satura y el policer del ISP descarta paquetes al azar.
- Asignar más del `33 %` del enlace a la cola `priority` (LLQ), provocando inanición en el tráfico de enrutamiento y datos críticos.
- Olvidar igualar `name`, `revision` o el mapeo `instance -> vlan` en toda la región MST, fragmentando el dominio sobre `MST0`.
- Configurar `bfd interval` demasiado bajo (`10 ms`) en routers virtuales con alta carga de CPU, causando falsos flappings.

## Checklist antes de avanzar

- [ ] Explicar cómo los tres atributos de región MST (`name`, `revision`, `vlan-to-instance`) determinan los límites de región.
- [ ] Configurar EtherChannel LACP (`active`/`passive`) y auditar con `show etherchannel summary`.
- [ ] Habilitar BFD sub-segundo en interfaces y OSPF/BGP validando con `show bfd neighbors`.
- [ ] Construir un policy-map MQC jerárquico (`shape average` + `priority` + `bandwidth remaining`).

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

Un enlace troncal congestionado rompe llamadas VoIP y una convergencia BGP de 180 segundos congela servicios críticos. **MSTP**, **BFD** y **MQC QoS** garantizan disponibilidad sub-segundo y latencia predecible en el núcleo empresarial.

## 1. QoS Modular (MQC) en Tres Pasos

1. **`class-map`:** clasifica tráfico (por DSCP `ef`/`af41` o ACL).
2. **`policy-map`:** asigna trato (`priority` para LLQ voz, `bandwidth remaining percent` para CBWFQ, `set dscp`).
3. **`service-policy output`:** aplica la política en la interfaz saliente WAN.

```cisco
class-map match-all CM_VOZ
 match dscp ef
class-map match-all CM_CRITICO
 match dscp af31 cs3
!
policy-map PM_WAN_OUT
 class CM_VOZ
  priority percent 20
 class CM_CRITICO
  bandwidth remaining percent 40
 class class-default
  fair-queue
```

## 2. BFD con OSPF y BGP

```cisco
interface GigabitEthernet0/0
 bfd interval 50 min_rx 50 multiplier 3
!
router ospf 1
 bfd all-interfaces
```

## Errores comunes

- Configurar regiones MST con distinto `revision`, `name` o mapeo `vlan -> instance` entre switches adyacentes, rompiendo las instancias internas.
- Aplicar `priority percent` muy alto (> 33%) sin policing, ahogando colas de control y datos.

## Checklist antes de avanzar

- [ ] Construir un policy-map MQC completo (`priority`, `bandwidth`, `class-default`).
- [ ] Validar sesiones BFD activas con `show bfd neighbors`.
- [ ] Verificar coincidencia exacta de región MST con `show spanning-tree mst configuration`.

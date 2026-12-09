---
title: "QoS Avanzado: Modelos DiffServ, Marcado DSCP/CoS, Policing, Shaping y WRED"
order: 18
duration: 50
objectives:
  - "Diferenciar los modelos de QoS (Best Effort, IntServ con RSVP y DiffServ basado en PHB y marcado DSCP)."
  - "Dominar los valores DSCP RFC 2474/4594 (EF, CS, AFxx con Drop Precedence) y los Trust Boundaries en la red LAN/WAN."
  - "Configurar mediante MQC colas LLQ, CBWFQ, Traffic Shaping, Policing Single/Dual-Rate y prevención de congestión WRED."
examTopics: ["ENCOR 4.2", "SPCOR 4.1"]
lab: "ccnp-11-qos-mqc-dscp"
quiz:
  - q: "¿Cuál es la diferencia fundamental de comportamiento en congestión entre Traffic Policing y Traffic Shaping?"
    options:
      - "Policing descarta o remarca inmediatamente los paquetes que exceden el CIR; Shaping almacena el exceso en búferes y lo suaviza a la tasa contratada"
      - "Shaping solo funciona en sentido input y Policing solo en output"
      - "Policing aumenta la latencia mediante búferes profundos y Shaping descarta sin búfer"
      - "No existe ninguna diferencia operativa en tráfico TCP"
    answer: 0
    explain: "Policing impone un techo duro (descarte/re-marcado inmediato sin retardo); Shaping amortigua ráfagas en cola para adaptar la salida a un enlace más lento."
  - q: "Dentro del sistema DSCP DiffServ, ¿qué valores y probabilidades de descarte representan AF41, AF42 y AF43?"
    options:
      - "Pertenecen a la clase AF4 (Streaming/Vídeo Interactivo); AF41 tiene menor probabilidad de descarte y AF43 la mayor"
      - "AF43 tiene máxima prioridad absoluta sobre EF (Voz)"
      - "Son valores de Capa 2 Ethernet CoS de 8 bits"
      - "Corresponden al campo TTL de IPv4"
    answer: 0
    explain: "En Assured Forwarding (AFxy), x (1–4) es la clase de cola y y (1–3) es la precedencia de descarte (1 = baja, 2 = media, 3 = alta dentro de esa misma clase)."
  - q: "¿Por qué conviene aplicar 'random-detect dscp-based' (WRED) en colas de datos TCP en lugar de Tail Drop?"
    options:
      - "Evita la sincronización global de TCP (TCP Global Synchronization) descartando aleatoriamente paquetes de bajo peso antes de llenar la cola"
      - "Prioriza paquetes UDP Best Effort sobre tráfico de voz EF"
      - "Duplica el ancho de banda físico del enlace Gigabit"
      - "Desactiva las colas CBWFQ automáticamente"
    answer: 0
    explain: "Con Tail Drop todas las sesiones TCP caen y reducen su ventana simultáneamente; WRED descarta selectivamente según DSCP antes de saturar el búfer, manteniendo alto el rendimiento promedio."
  - q: "¿Qué herramienta de QoS se configura sobre una interfaz WAN saliente para combinar reserva mínima garantizada (CBWFQ) con cola estricta de baja latencia para voz (LLQ)?"
    options:
      - "policy-map con 'priority percent' para voz y 'bandwidth percent' para datos aplicados con 'service-policy output'"
      - "access-list estándar aplicada en line vty"
      - "spanning-tree portfast"
      - "standby preempt"
    answer: 0
    explain: "En MQC, 'priority' crea la cola LLQ estricta (con policer implícito en congestión) y 'bandwidth' garantiza ancho de banda mínimo CBWFQ."
---

## Para qué sirve este tema

Cuando una red transmite únicamente correo o descarga de archivos, la pérdida ocasional de milisegundos pasa inadvertida. Sin embargo, al converger **VoIP, telepresencia, escritorios virtuales (VDI) y replicación de backups** sobre enlaces WAN limitados, un pico de tráfico masivo dispara el *jitter* y la pérdida de paquetes destruyendo las llamadas en vivo. **Quality of Service (QoS)** bajo arquitectura **DiffServ** y **Modular QoS CLI (MQC)** permite clasificar flujos en el borde, transportarlos con marcas estandarizadas y gestionar la congestión sin desperdiciar ancho de banda.

## Modelos de QoS, Marcado y Trust Boundaries

| Modelo QoS | Mecanismo | Escalabilidad | Uso Real |
| :--- | :--- | :--- | :--- |
| **Best Effort** | Sin priorización (FIFO) | Infinita | Internet público / redes sin congestión |
| **IntServ** | Reserva estado por flujo vía **RSVP** | Baja en WAN/Internet; alta en **MPLS-TE** | Redes críticas con reserva estricta de circuito |
| **DiffServ** | Clasifica y marca paquetes en bordes (**DSCP/CoS**); cada salto aplica **PHB** sin estado por flujo | **Muy Alta** | **Estándar empresarial LAN, Campus, WAN y SP** |

### Campos de Marcado y Tabla Oficial DSCP (RFC 2474 / 4594)
- **Capa 2 (802.1Q / 802.1p):** Campo **CoS / PCP** de **3 bits** (`0–7`, presente solo en enlaces troncales o puertos Voice VLAN).
- **Capa 3 (IPv4 ToS / IPv6 Traffic Class):** Usa 6 bits del byte DS (**DSCP**, valores `0–63`).
- **MPLS:** Campo **EXP / TC** de **3 bits** (`0–7`).

| Clase de Tráfico | PHB / DSCP | Valor Decimal | Valor Binario | CoS Equivalente | Aplicación / Regla |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Voz (Bearer)** | **`EF`** (Expedited Forwarding) | `46` | `101110` | `5` | Cola estricta LLQ (`priority`) |
| **Señalización Voz** | **`CS3`** / `AF31` | `24` / `26` | `011000` | `3` | SIP, SCCP, H.323 |
| **Vídeo Interactivo** | **`AF41`** (`AF42`/`AF43`) | `34` | `100010` | `4` | Videoconferencia Webex/Teams |
| **Control de Red** | **`CS6`** | `48` | `110000` | `6` | OSPF, BGP, EIGRP, HSRP, STP |
| **Datos Críticos** | **`AF21`** | `18` | `010010` | `2` | ERP, transacciones SQL, Citrix |
| **Best Effort** | **`BE` (`CS0`)** | `0` | `000000` | `0` | Navegación web, correo estándar |
| **Scavenger** | **`CS1`** | `8` | `001000` | `1` | Backups nocturnos, YouTube, P2P (menor prioridad que Best Effort) |

> **Regla del Trust Boundary:** Nunca confíes ciegamente en las marcas DSCP provenientes de PCs de usuarios finales (cualquier app podría marcar sus descargas como `EF 46`). La confianza (**Trust**) comienza en el **puerto del switch de acceso**: confía en el teléfono IP Cisco (`mls qos trust device cisco-phone`) y **remarca** en ingreso todo el tráfico de PCs hacia `BE`/`AF21` mediante políticas MQC.

## Gestión de Congestión (LLQ/CBWFQ), Policing, Shaping y WRED

1. **CBWFQ + LLQ (`priority` + `bandwidth`):** En congestión, la cola **LLQ** atiende primero de forma estricta los paquetes de voz (`EF`), aplicando un *policer* automático en caso de exceso para evitar que la voz asfixie completamente a las clases `bandwidth` (OSPF/BGP/ERP).
2. **Traffic Policing (`police`):** Mide flujos mediante *Token Bucket* (`CIR`, `Bc`, `Be`) con acciones **`conform-action transmit`**, **`exceed-action drop/set-dscp-transmit`** y **`violate-action drop`**. Se aplica en entrada o salida de contratos ISP/Norte-Sur y en **CoPP**.
3. **Traffic Shaping (`shape average`):** Solo opera en sentido **`output`**. Retiene ráfagas que exceden la tasa contratada (`CIR`) dentro de una cola virtual (clave en enlaces Gigabit conectados a circuitos ISP limitados a 50/100 Mbps o en **HQoS**).
4. **WRED (`random-detect dscp-based`):** Descarta preventivamente un porcentaje creciente de paquetes TCP con mayor *Drop Precedence* (`AFx3` antes que `AFx2` y `AFx1`) conforme la cola se llena, evitando que todas las sesiones TCP caigan simultáneamente por *Tail Drop* (*TCP Global Synchronization*).

## Configuración Completa MQC (HQoS + LLQ + CBWFQ + WRED) en IOS-XE

```cisco
configure terminal
! 1. Clasificación basada en marcas DSCP confiables
class-map match-any CM_VOZ
 match dscp ef
class-map match-any CM_VIDEO
 match dscp af41 af42 af43
class-map match-any CM_CRITICO
 match dscp af21 af22 cs3
!
! 2. Política Hija con LLQ, CBWFQ y WRED por DSCP
policy-map PM_WAN_CHILD
 class CM_VOZ
  priority percent 20
 class CM_VIDEO
  bandwidth percent 25
  random-detect dscp-based
 class CM_CRITICO
  bandwidth percent 30
  random-detect dscp-based
 class class-default
  fair-queue
  random-detect dscp-based
!
! 3. Política Padre HQoS conformando la interfaz 1G a un circuito contratado de 100 Mbps
policy-map PM_WAN_PARENT
 class class-default
  shape average 100000000
  service-policy PM_WAN_CHILD
!
interface GigabitEthernet0/0
 description Uplink WAN hacia Operador 100 Mbps CIR
 service-policy output PM_WAN_PARENT
end
```

```cisco
R1# show policy-map interface GigabitEthernet0/0
```

## Errores comunes

- **Aplicar `priority` o `bandwidth` sobre una interfaz física de 1 Gbps conectada a un puerto ISP capado a 50 Mbps sin `shape average`:** El router nunca detecta congestión local en 1 Gbps, por lo que las colas LLQ/CBWFQ no se activan y el proveedor descarta indiscriminadamente tráfico de voz en su policer.
- **Superar el 75 % asignado en clases `priority`/`bandwidth`:** Cisco IOS reserva por defecto el 25 % para control de red; si la suma excede 75 %, rechazará adjuntar la política salvo que se configure explícitamente `max-reserved-bandwidth`.
- **Aplicar `shape` en sentido `input`:** El shaping requiere almacenamiento en cola de salida (`output`); en entrada (`input`) solo puede usarse `police`.

## Checklist antes de avanzar

- [ ] Diferencio **IntServ** frente a **DiffServ** y memorizo las clases **DSCP** (`EF`, `AF41`, `AF21`, `CS6`, `CS1`).
- [ ] Diseño políticas jerárquicas **HQoS** (`shape average` padre + `LLQ/CBWFQ` hijo) mediante MQC.
- [ ] Contrasto **Policing** (descarte/re-marcado inmediato) frente a **Shaping** (encolamiento y suavizado).
- [ ] Explico cómo **WRED** (`random-detect dscp-based`) previene la sincronización global de TCP.

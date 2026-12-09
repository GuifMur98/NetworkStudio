---
title: "Calidad de Servicio (QoS): Fundamentos y Mecanismos"
order: 5
duration: 40
objectives:
  - "Comprender la necesidad de QoS en redes convergentes ante problemas de Delay, Jitter y Packet Loss."
  - "Diferenciar los modelos de QoS: Best Effort, IntServ (Integrated Services) y DiffServ (Differentiated Services)."
  - "Analizar el marcado de paquetes con campos CoS (802.1Q) y DSCP (IPv4/IPv6), y las técnicas de cola y conformado de tráfico."
examTopics: ["4.7"]
lab: "lab-34-qos-clasificacion-y-colas"
quiz:
  - q: "¿Qué fenómeno de red se define como la variación en el tiempo de retardo entre paquetes consecutivos que llegan al receptor?"
    options:
      - "Jitter"
      - "Latencia"
      - "Atenuación"
      - "Ancho de banda"
    answer: 0
    explain: "El Jitter es la variación temporal en el retardo de llegada de los paquetes. Es especialmente destructivo para el tráfico de voz y video en tiempo real."
  - q: "¿Cuántos bits utiliza el campo DSCP (Differentiated Services Code Point) en el encabezado IP para clasificar el tráfico?"
    options:
      - "6 bits (permitiendo 64 valores de clasificación diferentes)"
      - "3 bits (8 valores)"
      - "8 bits (256 valores)"
      - "16 bits"
    answer: 0
    explain: "DSCP utiliza los 6 bits más significativos del byte ToS/Traffic Class, lo que permite hasta 64 clases de servicio diferenciadas (los 2 bits restantes son para ECN)."
  - q: "¿Cuál es el valor DSCP comúnmente reservado para el tráfico de voz en tiempo real (VoIP) que requiere la máxima prioridad (Expedited Forwarding)?"
    options:
      - "EF (DSCP 46)"
      - "AF11 (DSCP 10)"
      - "CS0 (DSCP 0 / Best Effort)"
      - "AF41 (DSCP 34)"
    answer: 0
    explain: "Expedited Forwarding (EF) tiene el valor decimal DSCP 46 y está diseñado específicamente para tráfico de voz que no tolera retardo ni pérdida de paquetes."
  - q: "¿Cuál es la diferencia principal entre Traffic Policing (Vigilancia) y Traffic Shaping (Conformado)?"
    options:
      - "Policing descarta el tráfico excedente de inmediato, mientras que Shaping lo almacena en un búfer para suavizar la tasa de salida."
      - "Policing cifra los paquetes y Shaping los descomprime."
      - "Shaping solo funciona en switches de capa 2 y Policing en routers."
      - "Policing aumenta el ancho de banda del enlace automáticamente."
    answer: 0
    explain: "Policing aplica un límite estricto y descarta o remarca los paquetes que sobrepasan la tasa contratada. Shaping almacena el exceso en memoria (búfer) y lo envía a un ritmo constante para evitar descartes."
---

## Para qué sirve este tema

En las redes modernas convergentes, los mismos enlaces de fibra y cobre transportan simultáneamente **datos transaccionales** (web, correos, transferencias de archivos), **llamadas de voz sobre IP (VoIP)** y **videoconferencias en tiempo real**. El tráfico de datos tolera retardos y pérdidas gracias a las retransmisiones de TCP; sin embargo, una conversación de voz o video transmitida por UDP se vuelve ininteligible si hay retrasos o pérdida de paquetes. 

**QoS (Quality of Service)** proporciona mecanismos para priorizar el tráfico crítico sobre el tráfico no esencial cuando el enlace se congestiona.

## Problemas Clásicos que Resuelve QoS

1. **Falta de Ancho de Banda**: Demasiado tráfico intentando cruzar una interfaz lenta.
2. **Delay (Retardo / Latencia)**: El tiempo que tarda un paquete en viajar de origen a destino. Para voz humana interactiva no debe superar los **150 ms** de extremo a extremo.
3. **Jitter (Variación de retardo)**: Si un paquete de audio llega en 20 ms y el siguiente en 80 ms, la voz se entrecorta y distorsiona. No debe superar los **30 ms**.
4. **Packet Loss (Pérdida de paquetes)**: Descarte de tramas cuando los búferes de interfaz se llenan. En VoIP la pérdida de paquetes debe mantenerse inferior al **1%**.

## Modelos Arquitectónicos de QoS

| Modelo | Descripción | Ventajas / Desventajas |
|---|---|---|
| **Best Effort (Mejor Esfuerzo)** | El comportamiento por defecto de Internet. Todos los paquetes se tratan con la misma prioridad; no hay garantías. | Simple, sin configuración, pero pésimo para voz/video bajo congestión. |
| **IntServ (Integrated Services)** | Reserva recursos y ancho de banda garantizados de extremo a extremo en cada router antes de transmitir mediante el protocolo **RSVP**. | Altamente garantizado, pero no escala en grandes redes (los routers colapsan manteniendo estados de flujo). |
| **DiffServ (Differentiated Services)** | El estándar corporativo moderno. Cada paquete es clasificado y marcado en su cabecera al entrar a la red (CoS o DSCP). Los routers intermedios aplican políticas según la marca (*Per-Hop Behavior - PHB*). | Altamente escalable y flexible; no requiere señalización previa ni reserva de estado. |

## Mecanismos de Marcado: CoS vs DSCP

```text
Capa 2: Trama Ethernet 802.1Q (Campo PRI / CoS) -> 3 bits (0 a 7)
[ Preamble ] [ MAC Dest ] [ MAC Src ] [ 802.1Q Tag: CoS (3 bits) ] [ Type ] [ Payload ]

Capa 3: Cabecera IPv4 (Byte ToS) / IPv6 (Traffic Class)
[ Version ] [ IHL ] [ DSCP (6 bits) | ECN (2 bits) ] [ Total Length ] ...
```

### 1. Class of Service (CoS - Capa 2)
Usa los 3 bits del campo *Priority Code Point (PCP)* en la etiqueta 802.1Q. Permite 8 niveles (0 a 7). Solo existe mientras la trama viaja por enlaces troncales con etiquetado 802.1Q; al salir a un enlace de acceso o interfaz enrutada, el tag desaparece.

### 2. Differentiated Services Code Point (DSCP - Capa 3)
Usa los 6 bits superiores del byte Type of Service (IPv4) o Traffic Class (IPv6). Permite $2^6 = 64$ valores de prioridad que permanecen intactos a lo largo de toda la ruta IP.

#### Clases Estándar DSCP:
- **Default / Best Effort (CS0 / DSCP 0)**: Tráfico normal no prioritario.
- **Expedited Forwarding (EF - DSCP 46)**: Diseñado exclusivamente para tráfico de **Voz en tiempo real**. Recibe atención estricta e inmediata en la cola de salida (*Priority Queuing*).
- **Assured Forwarding (AF)**: 4 clases (AF1 a AF4) con 3 niveles de descarte cada una (ej. AF41 para video interactivo).
- **Class Selector (CS1 a CS7)**: Mantiene retrocompatibilidad con los 3 bits IP Precedence tradicionales.

## Técnicas de Gestión de Tráfico: Policing vs Shaping

```text
Tráfico de Entrada Excedente:
     ^^^^^^^  <--- Tráfico que supera la tasa contratada (ej. 100 Mbps)
_________________ Tasa Límite (100 Mbps)

[ Traffic Policing ]                    [ Traffic Shaping ]
Descarta o remarca el exceso de         Almacena el exceso en un búfer
inmediato. Genera caídas abruptas       y lo transmite de manera uniforme.
(comportamiento tipo "serrucho").       Introduce un leve retardo, pero evita pérdidas.
```

- **Queuing (Colas)**: Algoritmos para ordenar los paquetes en los búferes de salida (ej. **CBWFQ** - Class-Based Weighted Fair Queuing y **LLQ** - Low Latency Queuing para dar prioridad absoluta a VoIP).
- **Congestion Avoidance**: Mecanismos como **WRED (Weighted Random Early Detection)** que descartan paquetes TCP de forma preventiva y aleatoria antes de que el búfer se llene al 100%, evitando la sincronización global de caídas de ventana TCP.

## Errores comunes

- **Confundir Policing con Shaping**: Policing descarta el tráfico excedente de inmediato; Shaping lo retiene en un búfer temporal y lo dosifica de forma suave.
- **Asignar colas prioritarias a transferencias de archivos grandes**: Si se asigna prioridad absoluta (LLQ) a descargas HTTP o backups, el tráfico de datos acapara el enlace y mata el tráfico interactivo. La cola de baja latencia debe reservarse estrictamente para voz y video con control de admisión estricto.

## Checklist antes de avanzar

- [ ] Identifico las métricas clave de degradación: Latencia, Jitter y Packet Loss.
- [ ] Conozco las tolerancias de VoIP (Latencia < 150 ms, Jitter < 30 ms, Pérdida < 1%).
- [ ] Comprendo la diferencia entre los 3 bits de CoS (Capa 2) y los 6 bits de DSCP (Capa 3).
- [ ] Reconozco el valor DSCP EF (Expedited Forwarding / DSCP 46) para voz.
- [ ] Entiendo la diferencia de comportamiento entre Traffic Policing y Traffic Shaping.

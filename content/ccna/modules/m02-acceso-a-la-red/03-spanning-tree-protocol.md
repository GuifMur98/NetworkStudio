---
title: "Spanning Tree Protocol (STP / RSTP / PVST+)"
order: 3
duration: 45
objectives:
  - "Explicar los problemas que provoca la redundancia física en capa 2 sin STP (tormentas de broadcast y tablas CAM inestables)."
  - "Configurar y verificar Rapid PVST+ y manipular la elección del Root Bridge."
examTopics: ["2.4"]
lab: "lab-06-spanning-tree-root-bridge"
quiz:
  - q: "¿Por qué un bucle de capa 2 es mucho más peligroso que un bucle de capa 3?"
    options:
      - "Porque las tramas Ethernet carecen de un campo TTL (Time to Live) y circulan infinitamente."
      - "Porque los switches apagan automáticamente todas sus fuentes de poder."
      - "Porque las direcciones IP se reasignan aleatoriamente."
      - "Porque el protocolo OSPF se desconfigura."
    answer: 0
    explain: "La cabecera Ethernet no tiene campo TTL; una trama en bucle se replica y circula indefinidamente hasta colapsar los buffers del switch."
  - q: "¿Cuáles son los tres componentes del Bridge ID (BID) en IEEE 802.1t / PVST+?"
    options:
      - "Prioridad de Bridge (4 bits), Extended System ID (12 bits) y Dirección MAC (48 bits)."
      - "Dirección IP, máscara de red y número de puerto."
      - "Costo de ruta, nombre de host y versión de IOS."
      - "Número de serie, modelo del switch y cantidad de VLANs."
    answer: 0
    explain: "El BID se compone de la prioridad (múltiplos de 4096), el ID de la VLAN (Extended System ID) y la MAC address del switch."
  - q: "¿Qué switch resulta electo como Root Bridge en el algoritmo Spanning Tree?"
    options:
      - "El switch con el Bridge ID más bajo."
      - "El switch con la dirección IP más alta."
      - "El switch con mayor cantidad de puertos GigabitEthernet."
      - "El switch que arrancó primero."
    answer: 0
    explain: "STP siempre elige como Root Bridge al switch con el Bridge ID numéricamente más bajo (menor prioridad o menor MAC)."
  - q: "¿Qué función cumple la característica PortFast en switches Cisco?"
    options:
      - "Pasa un puerto de acceso directamente al estado Forwarding omitiendo Listening y Learning."
      - "Aumenta la velocidad del puerto de 1 Gbps a 10 Gbps."
      - "Cifra las tramas BPDU en el enlace troncal."
      - "Desactiva la conmutación de paquetes."
    answer: 0
    explain: "PortFast se configura en puertos que conectan a hosts finales para evitar esperas de 30 a 50 segundos antes de conectar a la red."
---

## Para qué sirve este tema

La redundancia en una red de campus es indispensable para evitar puntos únicos de falla. Si un enlace o switch falla, debe existir otro camino alternativo. Sin embargo, en la Capa 2 la redundancia crea bucles físicos que generan tres problemas devastadores:

1. **Tormentas de Broadcast (*Broadcast Storms*)**: Las tramas de broadcast se inundan por todos los puertos, se retroalimentan en círculo y consumen el 100% del procesador y del ancho de banda en segundos.
2. **Inestabilidad de la Tabla CAM (*MAC Flapping*)**: La misma dirección MAC se aprende alternativamente por interfaces distintas a gran velocidad, corrompiendo la tabla de reenvío.
3. **Múltiples copias de tramas Unicast**: Los hosts receptores reciben copias duplicadas de paquetes de datos.

El **Protocolo Spanning Tree (STP)** resuelve este dilema bloqueando selectivamente los puertos redundantes para crear una topología lógica libre de bucles (*árbol de expansión*), activándolos automáticamente si el camino principal falla.

## Algoritmo Spanning Tree (STA)

El algoritmo opera en 3 pasos deterministas:

1. **Elegir un Root Bridge por red (o por VLAN)**: El switch con el **menor Bridge ID (BID)** se convierte en el centro de la topología.
2. **Elegir un Root Port (RP) en cada switch que no sea Root**: Es el puerto con el menor costo de ruta hacia el Root Bridge.
3. **Elegir un Designated Port (DP) por cada segmento de red**: El puerto que ofrece el menor costo hacia el Root; permanece en estado *Forwarding*.
4. **Los puertos restantes se convierten en Alternate / Blocking Ports (AP)**: Permanecen bloqueados para evitar el bucle.

```text
Costos de interfaz STP IEEE estándar:
- 10 Gbps: Costo 2
- 1 Gbps (GigabitEthernet): Costo 4 (o 20000 en path cost largo)
- 100 Mbps (FastEthernet): Costo 19
- 10 Mbps: Costo 100
```

## Evolución de Spanning Tree

| Estándar | Protocolo | Tiempo de Convergencia | Instancias de Árbol |
|---|---|---|---|
| IEEE 802.1D (1990) | STP Clásico | 30 a 50 segundos | 1 (CST para toda la red) |
| Cisco PVST+ | Per-VLAN Spanning Tree | 30 a 50 segundos | 1 instancia por cada VLAN |
| IEEE 802.1w (2001) | RSTP (Rapid STP) | Menos de 1 segundo (msec) | 1 para toda la red |
| Cisco Rapid PVST+ | PVRST+ | Menos de 1 segundo | 1 instancia RSTP por cada VLAN |
| IEEE 802.1s | MSTP (Multiple STP) | Menos de 1 segundo | Mapea múltiples VLANs a pocas instancias |

## Configuración de Rapid PVST+ en Cisco IOS

```text
! Habilitar Rapid PVST+ (recomendación estándar de Cisco)
Switch(config)# spanning-tree mode rapid-pvst

! Forzar a un switch a ser el Root Bridge primario para la VLAN 10
Switch(config)# spanning-tree vlan 10 priority 4096
! O usando la macro oficial:
Switch(config)# spanning-tree vlan 10 root primary

! Configurar el switch de respaldo como Root secundario
Switch(config)# spanning-tree vlan 10 priority 8192
! O usando la macro:
Switch(config)# spanning-tree vlan 10 root secondary

! Optimización para puertos de usuario final
Switch(config)# interface GigabitEthernet0/1
Switch(config-if)# switchport mode access
Switch(config-if)# switchport access vlan 10
Switch(config-if)# spanning-tree portfast
Switch(config-if)# spanning-tree bpduguard enable
```

## Mecanismos de Protección STP (STP ToolKit)

- **PortFast**: Pone el puerto inmediatamente en estado de reenvío. Solo se debe configurar en puertos conectados a PCs, servidores o impresoras, jamás entre switches.
- **BPDU Guard**: Si un puerto con PortFast recibe una trama BPDU (lo que indica que alguien conectó un switch no autorizado), el switch apaga inmediatamente el puerto y lo coloca en estado `err-disabled`.
- **Root Guard**: Evita que un switch recién conectado con prioridad baja usurpe el rol de Root Bridge.
- **BPDU Filter**: Suprime el envío y recepción de BPDUs en un puerto.

## Estados de Puerto STP (802.1D vs RSTP 802.1w) y Anatomía del Bridge ID

Mientras que 802.1D tarda hasta **50 segundos** (`20s Max Age + 15s Listening + 15s Learning`) en recuperar un enlace bloqueado, **RSTP (802.1w)** condensa los estados a **Discarding**, **Learning** y **Forwarding** y negocia roles directamente mediante handshakes *Proposal/Agreement* entre switches en milisegundos:

| Estado 802.1D | Estado RSTP (802.1w) | ¿Reenvía Tramas de Datos? | ¿Aprende MACs en Tabla CAM? |
| :--- | :--- | :---: | :---: |
| **Disabled / Blocking** | **Discarding** | No | No |
| **Listening** (15 s) | **Discarding** | No | No |
| **Learning** (15 s) | **Learning** | No | **Sí** |
| **Forwarding** | **Forwarding** | **Sí** | **Sí** |

### Anatomía del Bridge ID (8 Bytes) y Lectura de `show spanning-tree`
El **BID** consta de **Bridge Priority (4 bits en múltiplos de 4096, defecto `32768`)** + **Extended System ID (12 bits = VLAN ID)** + **Dirección MAC base del switch (48 bits)**. Por ejemplo, en la VLAN 10 con prioridad por defecto, el BID será `32778`.

```text
SW-CORE# show spanning-tree vlan 10
VLAN0010
  Spanning tree enabled protocol rstp
  Root ID    Priority    4106
             Address     0050.56ab.1100
             This bridge is the Root
             Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec

Interface           Role Sts Cost      Prio.Nbr Type
------------------- ---- --- --------- -------- --------------------------------
Gi0/0               Desg FWD 4         128.1    P2p
Gi0/1               Desg FWD 4         128.2    P2p Edge
```

Observa cómo `P2p Edge` indica un enlace con **PortFast** activo hacia un host final, y cómo si un enlace unidireccional dejara de entregar BPDUs sin perder señal física, herramientas como **Loop Guard** (`spanning-tree guard loop`) o **UDLD** evitarían que el puerto bloqueado pase erróneamente a *Forwarding*.

## Errores comunes

- **Conectar switches entre sí con PortFast activado sin BPDU Guard**: Puede generar un bucle instantáneo antes de que STP logre detectar la topología.
- **Dejar la prioridad por defecto (32768) en todos los switches**: Provoca que el Root Bridge se elija por la dirección MAC más baja, que suele pertenecer al switch más antiguo o menos potente de la empresa.
- **Inconsistencia de modo STP**: Mezclar switches en modo PVST clásico con switches en Rapid-PVST puede degradar la convergencia a los tiempos lentos de 802.1D (50 segundos).

## Checklist antes de avanzar

- [ ] Entiendo cómo se calcula el Bridge ID (Prioridad + Sys-ID-Ext + MAC).
- [ ] Sé cómo interpretar los roles de puerto: Root Port, Designated Port y Alternate Port.
- [ ] Sé cómo configurar `spanning-tree vlan X priority` en múltiplos de 4096.
- [ ] Sé aplicar `spanning-tree portfast` y `bpduguard enable` para proteger el acceso.

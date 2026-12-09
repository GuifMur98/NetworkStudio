---
title: "CCNA 05 · Switching Campus L2: VLANs, Trunks 802.1Q, Rapid PVST+/MSTP y EtherChannel LACP"
order: 28
category: "Cisco CCNA"
description: "Manual técnico avanzado de conmutación Layer 2 en redes campus Cisco: diseño de VLANs, etiquetado IEEE 802.1Q, mecánica interna de Rapid PVST+ y MSTP, protecciones STP, EtherChannel LACP/PAgP y Router-on-a-Stick frente a SVIs."
readTimeMinutes: 45
---

# Manual Técnico: Switching Campus L2 — VLANs, Trunks 802.1Q, STP y EtherChannel (CCNA 200-301 v1.1)

## 1. Propósito Operativo de la Conmutación Determinista en Campus

En una arquitectura de campus empresarial de tres capas (*Core / Distribution / Access*) o de núcleo colapsado (*Collapsed Core*), el plano de conmutación de Capa 2 (**Layer 2 Switching**) constituye el tejido de acceso sobre el cual convergen estaciones de trabajo, teléfonos IP, puntos de acceso inalámbricos y servidores locales. Un error aparentemente menor en este estrato —como dejar habilitada la negociación automática DTP, mantener el diámetro de Spanning Tree sin puente raíz determinista o configurar desequilibrios de agregación en un EtherChannel— puede desencadenar tormentas de *broadcast* en milisegundos, agotamiento de CPU en los switches de distribución o agujeros negros silenciosos de tráfico (*blackholing*).

El objetivo de este manual es dominar no solo la sintaxis Cisco IOS para configurar **VLANs**, enlaces troncales **IEEE 802.1Q**, **Rapid PVST+ / MSTP** y **EtherChannel LACP**, sino comprender la mecánica exacta a nivel de trama Ethernet, tablas CAM/MAC, intercambio de BPDUs y algoritmos de hash de port-channel que evalúa el dominio **2.0 Network Access** del examen **CCNA 200-301 v1.1**.

---

## 2. Arquitectura Switching Campus L2: Plano de Datos y Control

Un switch moderno ejecuta el reenvío de tramas en hardware mediante **ASICs** (*Application-Specific Integrated Circuits*) consultando la **tabla MAC (CAM)** en nanosegundos (*wire-speed*). Sin embargo, para mantener esa eficiencia sin colapsar por bucles físicos necesarios para la redundancia, el plano de control L2 coordina tres subsistemas simultáneos: segmentación por **VLANs**, transporte multiplexado por **802.1Q** y prevención de bucles por **STP** sobre agregaciones lógicas **EtherChannel**.

![Arquitectura Switching Campus L2: Trunks 802.1Q, Rapid PVST+/MSTP y EtherChannel LACP](/illustrations/manuals/ccna-05-switching-vlans-stp-etherchannel.svg)

### Componentes Clave de la Topología Campus

1. **Switches de Distribución (`DIST-SW1` y `DIST-SW2`):** Actúan como **Root Bridge primario y secundario** de Spanning Tree, concentran las interfaces virtuales conmutadas (**SVI / L3**) o sirven de puente hacia el router de borde, y mantienen enlaces redundantes agregados mediante **EtherChannel LACP**.
2. **Enlaces Troncales IEEE 802.1Q:** Multiplexan múltiples VLANs entre switches de acceso y distribución insertando una etiqueta de **4 bytes** en el encabezado Ethernet, preservando el aislamiento de los dominios de *broadcast*.
3. **Switches de Acceso (`ACC-SW1`, `ACC-SW2`):** Conectan dispositivos finales mediante puertos en modo `access` con **PortFast**, **BPDU Guard** y **VLAN de voz** para telefonía IP, mientras bloquean los enlaces ascendentes redundantes según los cálculos de Rapid PVST+.
4. **Agregación EtherChannel (`Port-Channel`):** Combina entre 2 y 8 enlaces físicos idénticos en una única interfaz lógica L2 o L3. Para Spanning Tree, todo el *bundle* aparece como **un solo enlace lógico**, evitando que STP bloquee enlaces paralelos que aportan ancho de banda y tolerancia a fallos sub-segundo.

---

## 3. Deep-Dive Técnico: Etiquetado 802.1Q, Rapid PVST+ y LACP

### 3.1 Anatomía de la Trama IEEE 802.1Q y Seguridad de VLAN Nativa

A diferencia del protocolo propietario obsoleto ISL (que encapsulaba toda la trama original), **IEEE 802.1Q** inserta una etiqueta de **4 bytes (32 bits)** inmediatamente después de la dirección MAC de origen, obligando al switch emisor a recalcular el campo **FCS (Frame Check Sequence)** de 4 bytes al final de la trama:

- **TPID (*Tag Protocol Identifier*, 16 bits):** Valor fijo `0x8100` que indica al receptor que la trama contiene una etiqueta 802.1Q.
- **PCP (*Priority Code Point*, 3 bits):** Marca de prioridad **Class of Service (CoS, 0–7)** utilizada para QoS L2 (por ejemplo, `CoS 5` para voz y `CoS 3` para señalización).
- **DEI (*Drop Eligible Indicator*, 1 bit):** Indica si la trama puede descartarse ante congestión.
- **VID (*VLAN Identifier*, 12 bits):** Identifica la VLAN (`1` a `4094`, reservando `0` y `4095`).

La **VLAN Nativa** es la única VLAN cuyas tramas cruzan el enlace troncal **sin etiqueta 802.1Q**. Por defecto es la VLAN `1`, lo que representa un vector clásico de ataque **VLAN Hopping (*Double Tagging*)**. En producción debe reasignarse a una VLAN dedicada y sin puertos de usuario (por ejemplo, VLAN `999`), asegurarse de que coincida en ambos extremos del trunk para evitar alertas de CDP y bucles, y opcionalmente activar `vlan dot1q tag native` en el plano global.

Además, recuerda el comportamiento de **DTP (*Dynamic Trunking Protocol*)**: un puerto en `dynamic auto` forma trunk si el vecino está en `dynamic desirable` o `trunk`, pero en `dynamic auto` contra `dynamic auto` permanece en modo `access`. La regla de oro en ingeniería Cisco es **deshabilitar DTP explícitamente** con `switchport mode trunk` seguido de `switchport nonegotiate` en enlaces entre switches, y `switchport mode access` en puertos hacia hosts.

### 3.2 Convergencia Interna de Rapid PVST+ (802.1w) frente a STP Clásico (802.1D)

Spanning Tree clásico (**802.1D**) dependía de temporizadores pasivos: cuando fallaba un enlace indirecto, el puerto bloqueado tardaba hasta **50 segundos** (`Max Age 20s` + `Listening 15s` + `Learning 15s`) en comenzar a reenviar tráfico, provocando caídas masivas de sesiones TCP y llamadas VoIP. **Rapid PVST+ (basado en IEEE 802.1w)** reduce la convergencia a **1–2 segundos** mediante mecanismos activos:

1. **Elección del Root Bridge:** Gana el switch con menor **Bridge ID (BID)** compuesto por `Prioridad (múltiplos de 4096, default 32768) + Extended System ID (número de VLAN) + MAC base`. Por ejemplo, para la VLAN 10 con prioridad por defecto, el BID vale `32778`.
2. **Roles de Puerto en 802.1w:**
   - **Root Port (RP):** Único puerto en cada switch no-raíz con el menor costo acumulado hacia el Root Bridge (en empate: menor BID del vecino → menor prioridad de puerto del vecino → menor número de puerto del vecino).
   - **Designated Port (DP):** Un puerto por segmento Ethernet responsable de reenviar BPDUs hacia abajo; en el Root Bridge, todos los puertos activos son *Designated*.
   - **Alternate Port:** Puerto en estado **Discarding** que ofrece una ruta de respaldo hacia el Root Bridge y puede asumir el rol de *Root Port* instantáneamente ante fallo del enlace principal (equivalente a *UplinkFast* integrado).
   - **Backup Port:** Puerto en estado **Discarding** que recibe sus propias BPDUs (por ejemplo, a través de un hub o bucle en el mismo segmento).
3. **Negociación Proposal / Agreement:** En enlaces punto a punto (`Full-Duplex`), dos switches sincronizan su transición a *Forwarding* mediante un apretón de manos BPDU explícito sin esperar los temporizadores `Forward Delay` de 15 segundos, aislando temporalmente puertos no-edge (*Sync*) para garantizar ausencia absoluta de bucles durante el cambio de estado.

### 3.3 Protecciones Críticas de Capa 2

- **PortFast (`spanning-tree portfast`):** Permite que puertos conectados a PCs, impresoras o servidores pasen directamente a *Forwarding* omitiendo estados intermedios. **Nunca debe activarse en enlaces entre switches**.
- **BPDU Guard (`spanning-tree bpduguard enable`):** Si un puerto *Edge/PortFast* recibe cualquier BPDU (porque alguien conectó un switch de escritorio no autorizado), coloca inmediatamente el puerto en estado **`err-disabled`**.
- **Root Guard (`spanning-tree guard root`):** Se aplica en puertos orientados hacia switches de acceso o clientes externos; si recibe una BPDU superior (menor BID) intentando usurpar el rol de Root Bridge, pone el puerto en **`root-inconsistent`** mientras persistan esas BPDUs.

### 3.4 Agregación EtherChannel: LACP (802.3ad) vs PAgP vs Static On

| Característica | **LACP (IEEE 802.3ad / 802.1ax)** | **PAgP (Propietario Cisco)** | **Static (`mode on`)** |
| :--- | :--- | :--- | :--- |
| **Interoperabilidad** | **Estándar abierto** (Cisco, Arista, Linux, VMware, FortiGate) | Solo equipos Cisco IOS/NX-OS | Cualquier equipo, pero **sin negociación ni validación** |
| **Modos Válidos para Formar Bundle** | `active` ↔ `active` o `active` ↔ `passive` | `desirable` ↔ `desirable` o `desirable` ↔ `auto` | `on` ↔ `on` (mezclar `on` con `active`/`desirable` falla) |
| **Límite de Enlaces** | Hasta **16 puertos** configurados (8 activos + 8 *hot-standby*) | Hasta **8 puertos** activos | Hasta **8 puertos** activos |
| **Seguridad ante Error de Cableado** | Verifica identidad del vecino mediante LACPDU antes de activar el *Port-Channel* | Verifica identidad con paquetes PAgP | **Riesgo severo de bucle L2** si un extremo no tiene `mode on` |

Para que dos o más puertos se agrupen correctamente en un `Port-Channel`, **deben coincidir exactamente** en ambos extremos: velocidad, dúplex, modo (`access` o `trunk`), VLAN nativa, lista de VLANs permitidas y MTU. Asimismo, el balanceo de tráfico no reparte paquetes por flujo *round-robin* (lo que causaría desorden TCP), sino calculando un **hash determinista** (`port-channel load-balance src-dst-ip` o `src-dst-port`).

---

## 4. Comparativa: Router-on-a-Stick frente a Switch Multicapa (SVIs)

| Criterio de Diseño | **Router-on-a-Stick (Subinterfaces 802.1Q)** | **Switch L3 Multicapa (SVIs + Puertos Enrutados)** |
| :--- | :--- | :--- |
| **Plano de Reenvío** | Procesamiento en CPU/software del router | **ASICs hardware (CEF)** a velocidad de cable (*wire-speed*) |
| **Cuello de Botella** | Un único enlace físico compartido de ida y vuelta (*hairpinning*) | Backplane interno de decenas/cientos de Gbps |
| **Escalabilidad** | Sucursales pequeñas (< 200 usuarios, pocas VLANs) | **Núcleo/Distribución de Campus** y Data Centers |
| **Requisito en Cisco IOS** | Encapsulación `encapsulation dot1Q <vlan>` en subinterfaces | Comando global **`ip routing`** + `interface Vlan<id>` |

---

## 5. Implementación Completa y Verificación en Producción

### Bloque 1: Distribución L3 (`DIST-SW1`) — Root Primario, LACP, Trunking Endurecido y SVIs

```cisco
enable
configure terminal
hostname DIST-SW1
!
! 1. Habilitar modo Rapid PVST+ y asegurar Root Primario para VLANs 10, 20 y 99
spanning-tree mode rapid-pvst
spanning-tree vlan 10,20,99 root primary
spanning-tree portfast edge bpduguard default
!
! 2. Declarar VLANs explícitamente incluyendo VLAN Nativa dedicada y Blackhole
vlan 10
 name CORP-DATOS
vlan 20
 name VOIP
vlan 99
 name MGMT
vlan 999
 name NATIVE-UNUSED
exit
!
! 3. Configurar Port-Channel 1 con LACP hacia ACC-SW1 (Puertos Gi0/1 y Gi0/2)
interface range GigabitEthernet0/1 - 2
 description Uplink hacia ACC-SW1 (LACP)
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 999
 switchport trunk allowed vlan 10,20,99
 switchport nonegotiate
 channel-protocol lacp
 channel-group 1 mode active
 no shutdown
exit
!
interface Port-channel1
 description Po1 Trunk LACP hacia ACC-SW1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 999
 switchport trunk allowed vlan 10,20,99
 switchport nonegotiate
exit
!
! 4. Activar enrutamiento L3 hardware y configurar SVIs
ip routing
interface Vlan10
 description Gateway CORP-DATOS
 ip address 10.10.10.1 255.255.255.0
 no shutdown
interface Vlan20
 description Gateway VOIP
 ip address 10.10.20.1 255.255.255.0
 no shutdown
interface Vlan99
 description Gateway MGMT
 ip address 10.10.99.1 255.255.255.0
 no shutdown
end
copy running-config startup-config
```

### Bloque 2: Switch de Acceso (`ACC-SW1`) — LACP Pasivo, PortFast, Voice VLAN y Verificación

```cisco
enable
configure terminal
hostname ACC-SW1
spanning-tree mode rapid-pvst
!
vlan 10
 name CORP-DATOS
vlan 20
 name VOIP
vlan 99
 name MGMT
vlan 999
 name NATIVE-UNUSED
exit
!
interface range GigabitEthernet0/1 - 2
 description Uplink hacia DIST-SW1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 999
 switchport trunk allowed vlan 10,20,99
 switchport nonegotiate
 channel-protocol lacp
 channel-group 1 mode passive
 no shutdown
exit
!
! Puertos de usuario con VLAN de datos + VLAN de voz + PortFast + BPDU Guard
interface range GigabitEthernet0/10 - 20
 description Puestos de Usuario + Telefono IP
 switchport mode access
 switchport access vlan 10
 switchport voice vlan 20
 spanning-tree portfast
 spanning-tree bpduguard enable
 no shutdown
exit
!
interface Vlan99
 ip address 10.10.99.11 255.255.255.0
 no shutdown
exit
ip default-gateway 10.10.99.1
end
copy running-config startup-config
```

### Bloque 3: Comandos de Auditoría y Salidas Esperadas de Producción

```text
DIST-SW1# show etherchannel summary
Flags:  D - down        P - bundled in port-channel
        I - stand-alone s - suspended
        H - Hot-standby (LACP only)
        R - Layer3      S - Layer2
        U - in use      f - failed to allocate aggregator
Group  Port-channel  Protocol    Ports
------+-------------+-----------+-----------------------------------------------
1      Po1(SU)         LACP      Gi0/1(P)    Gi0/2(P)

DIST-SW1# show interfaces trunk
Port        Mode             Encapsulation  Status        Native vlan
Po1         on               802.1q         trunking      999

Port        Vlans allowed on trunk
Po1         10,20,99
Port        Vlans in spanning tree forwarding state and not pruned
Po1         10,20,99

DIST-SW1# show spanning-tree vlan 10
VLAN0010
  Spanning tree enabled protocol rstp
  Root ID    Priority    24586
             Address     001e.bd4a.1100
             This bridge is the Root
Interface           Role Sts Cost      Prio.Nbr Type
------------------- ---- --- --------- -------- --------------------------------
Po1                 Desg FWD 3         128.65   P2p
```

Observa en las salidas tres indicadores clave de salud: `Po1(SU)` con ambos miembros en estado `(P)` (*bundled*), la VLAN nativa `999` consistente en el trunk sin VLAN 1 expuesta, y `Priority 24586` (`24576 + 10`) confirmando `This bridge is the Root` en `DIST-SW1` con `Po1` en rol `Desg FWD` y tipo `P2p` (apto para convergencia rápida RSTP).

---

## 6. Caso Clínico Resuelto: Caída Intermitente y Port-Channel Suspendido tras Ventana de Cambio

**Síntoma reportado:** Tras añadir un nuevo cableado entre `ACC-SW1` y `DIST-SW1` para ampliar `Port-Channel 1` a 2 Gbps, los usuarios de la VLAN 10 pierden conectividad durante 30 segundos periódicamente y `Gi0/2` no aparece activo dentro del *bundle*.

**Diagnóstico metódico paso a paso:**
1. En `ACC-SW1`, `show etherchannel summary` muestra `Gi0/1(P) Gi0/2(I)` (*stand-alone*) o `Gi0/2(s)` (*suspended*). El flag `(I)` significa que `Gi0/2` no recibe respuestas LACPDU del vecino y actúa como enlace independiente, creando un bucle o un estado bloqueado por STP.
2. Ejecuta `show lacp neighbor` y `show running-config interface Gi0/2` en ambos extremos. Se detecta que en `DIST-SW1`, `Gi0/2` tenía `switchport trunk allowed vlan 10,20` omitiendo la VLAN `99`, mientras `Gi0/1` permitía `10,20,99`. Además, en `ACC-SW1`, un puerto estaba configurado con `channel-group 1 mode passive` frente a `mode passive` en el lado opuesto (dos extremos pasivos nunca inician la negociación LACP).
3. **Resolución quirúrgica:**
   - Aplicar `shutdown` al `Port-channel1` o a los miembros antes de corregir parámetros de trunking.
   - Estandarizar `switchport trunk allowed vlan 10,20,99` y `switchport trunk native vlan 999` directamente bajo `interface Port-channel1` (que propaga a sus miembros) o de forma idéntica en `Gi0/1 - 2`.
   - Configurar `channel-group 1 mode active` en `DIST-SW1`.
   - Levantar con `no shutdown` y confirmar `Po1(SU)` con `Gi0/1(P) Gi0/2(P)`.

---

## 7. Errores comunes y troubleshooting en producción

- **Dejar ambos extremos de LACP en `passive` o ambos PAgP en `auto`:** Ninguno transmite tramas de negociación iniciales y el EtherChannel nunca se forma. Regla: al menos un lado debe ser `active` (LACP) o `desirable` (PAgP); idealmente `active` en ambos lados.
- **Native VLAN Mismatch entre extremos de un Trunk:** Provoca alertas constantes de CDP (`%CDP-4-NATIVE_VLAN_MISMATCH`) y puentea inadvertidamente dos dominios de *broadcast* distintos (por ejemplo, tráfico de usuarios cayendo en la VLAN de gestión), rompiendo la seguridad y generando bucles STP.
- **Activar `spanning-tree portfast` en un enlace troncal hacia otro switch:** Suprime la escucha inicial de BPDUs y crea micro-bucles transitorios de broadcast cada vez que el enlace sube. Aplica `portfast` + `bpduguard` exclusivamente en puertos de acceso final (o usa `portfast trunk` únicamente hacia servidores ESXi/KVM que no participan en STP).
- **Olvidar `ip routing` en un switch multicapa L3:** Aunque las SVIs `Vlan10` y `Vlan20` aparezcan `up/up` con sus IPs, el switch no reenviará paquetes entre subredes hasta ejecutar `ip routing` en configuración global.
- **Mezclar `channel-group X mode on` contra `active`/`desirable`:** El extremo en `mode on` asume que el bundle está operativo sin negociar, mientras el extremo LACP mantiene sus puertos suspendidos o independientes, causando pérdida parcial de tráfico o tormentas de broadcast.

---

## 8. Checklist de dominio y verificación rápida

- [ ] Configuro VLANs nombradas, separo la VLAN nativa de la VLAN `1` y deshabilito DTP con `switchport nonegotiate`.
- [ ] Valido troncales con `show interfaces trunk` comprobando encapsulación `802.1q`, VLAN nativa coincidente y lista exacta de VLANs permitidas.
- [ ] Diseño topologías **Rapid PVST+** deterministas fijando Root Primario (`priority 24576` o `root primary`) y Secundario (`priority 28672` o `root secondary`) en los switches de distribución.
- [ ] Protejo todo puerto de acceso final con **PortFast**, **BPDU Guard** y verifico puertos bloqueados por errores mediante `show interfaces status err-disabled`.
- [ ] Despliego **EtherChannel LACP (`active`/`passive`)** asegurando coincidencia exacta de velocidad, dúplex, modo trunk y VLANs permitidas antes de habilitar el *bundle*.
- [ ] Verifico `show etherchannel summary` buscando el estado `PoX(SU)` con todos los enlaces miembros marcados como `(P)`.

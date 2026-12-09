---
title: "Spanning Tree Completo: 802.1D, PVST+, RSTP, Rapid PVST+, MSTP y Protecciones"
order: 12
duration: 45
objectives:
  - "Comparar todas las variantes oficiales de Spanning Tree: 802.1D CST, Cisco PVST+, RSTP (802.1w), Rapid PVST+ y MSTP (802.1s)."
  - "Diseñar regiones e instancias MSTP (mapear cientos de VLANs en pocos árboles de expansión RSTP) para escalar campus grandes."
  - "Configurar la suite completa de protección L2 STP Toolkit: PortFast, BPDU Guard, Root Guard, Loop Guard, BPDU Filter y UDLD."
examTopics: ["2.5"]
lab: "lab-31-rapid-stp-portfast-bpduguard"
quiz:
  - q: "¿Qué problema de escalabilidad resuelve Multiple Spanning Tree Protocol (MSTP / IEEE 802.1s) frente a Cisco Rapid PVST+?"
    options:
      - "Agrupa cientos o miles de VLANs en un número reducido de instancias lógicas (MSTIs), ahorrando CPU/RAM mientras conserva convergencia rápida RSTP y balanceo por enlaces"
      - "Elimina por completo las tramas BPDU permitiendo bucles físicos L2"
      - "Enruta paquetes IPv4 entre VLANs sin necesidad de router"
      - "Solo soporta 1 instancia única sin balanceo posible entre dos enlaces troncales"
    answer: 0
    explain: "Rapid PVST+ crea 1 instancia independiente por cada VLAN (costoso con 1,000 VLANs); MSTP mapea múltiples VLANs a unas pocas instancias MST (ej. pares e impares)."
  - q: "¿Qué tres atributos deben coincidir exactamente en todos los switches para pertenecer a la misma Región MSTP?"
    options:
      - "Region Name, Revision Number y la tabla VLAN-to-Instance mapping"
      - "Hostname, IP de gestión SVI y VLAN nativa"
      - "Dirección MAC base, versión de IOS y dominio VTP"
      - "Costo de puerto, Hello Time y ancho de banda LACP"
    answer: 0
    explain: "Si difiere el nombre de región, el número de revisión o el mapeo VLAN->MSTI, los switches se consideran regiones separadas interactuando mediante la instancia común CST/IST 0."
  - q: "¿Cuál es la diferencia operativa entre Root Guard y Loop Guard en Spanning Tree?"
    options:
      - "Root Guard bloquea (root-inconsistent) un puerto si recibe una BPDU superior; Loop Guard bloquea (loop-inconsistent) un puerto Alternativo/Root que deja de recibir BPDUs por fallo unidireccional"
      - "Root Guard desactiva PortFast y Loop Guard habilita EtherChannel"
      - "Ambos ponen el puerto permanentemente en err-disabled requiriendo shutdown/no shutdown"
      - "Loop Guard solo actúa en puertos de acceso hacia PCs"
    answer: 0
    explain: "Root Guard protege el perímetro del Root Bridge frente a switches con menor BID; Loop Guard evita que un enlace bloqueado pase a Forwarding ante pérdida silenciosa de BPDUs."
  - q: "¿Por qué suele ser peligroso habilitar BPDU Filter a nivel de interfaz ('spanning-tree bpdufilter enable') en un puerto conectado a otro switch?"
    options:
      - "Suprime por completo el envío y recepción de BPDUs en ese puerto, cegando a STP y permitiendo la formación de bucles L2 catastróficos"
      - "Aumenta el consumo de CPU al enviar BPDUs cada 10 ms"
      - "Cambia la encapsulación de 802.1Q a ISL automáticamente"
      - "Convierte la interfaz en puerto Access de VLAN 1"
    answer: 0
    explain: "BPDU Filter en interfaz desactiva de facto Spanning Tree en ese puerto; en cambio, habilitado globalmente ('default') solo silencia puertos PortFast mientras no reciban ninguna BPDU."
---

## Para qué sirve este tema

En CCNA/CCNP es común memorizar `spanning-tree mode rapid-pvst`, pero un ingeniero profesional debe conocer **todas las variantes históricas y modernas de Spanning Tree** para saber cuál desplegar según tamaño de red, interoperabilidad multi-fabricante y capacidad de CPU, además de blindar la topología L2 con **Root Guard**, **Loop Guard** y **UDLD** contra fallos físicos silenciosos o inserción de switches no autorizados.

## Comparativa Exhaustiva de los 5 Tipos de Spanning Tree

| Estándar / Protocolo | Origen | Instancias de Árbol | Convergencia | Balanceo de Carga | Cuándo Usarlo |
| :--- | :--- | :--- | :---: | :--- | :--- |
| **STP (802.1D)** | IEEE | 1 común (*CST*) para todas las VLANs | Lenta (`30–50 s`) | No (bloquea el mismo puerto para todas las VLANs) | Obsoleto; solo interoperabilidad heredada |
| **PVST+** | Cisco | 1 instancia 802.1D **por cada VLAN** | Lenta (`30–50 s`) | Sí (Root Bridge distinto para VLAN pares vs impares) | Reemplazado por Rapid PVST+ |
| **RSTP (802.1w)** | IEEE | 1 común (*CST*) | **Rápida (`< 1 s`)** | No (árbol único global) | Switches L2 sencillos multi-vendor sin múltiples VLANs balanceadas |
| **Rapid PVST+** | Cisco | 1 instancia RSTP **por cada VLAN** | **Rápida (`< 1 s`)** | **Sí** (balanceo granular por VLAN) | **Estándar en campus Cisco pequeños/medianos (< 100 VLANs)** |
| **MSTP (802.1s)** | IEEE | **Múltiples VLANs mapeadas a pocas instancias (`MSTIs`)** | **Rápida (`< 1 s`, usa RSTP internamente)** | **Sí** (por instancia MSTI, ej. MST 1 y MST 2) | **Campus grandes (> 100 VLANs), Data Center legado y redes multi-fabricante** |

## Diseño e Implementación de MSTP (IEEE 802.1s)

Con 500 VLANs en `Rapid PVST+`, el switch debe procesar y enviar 500 BPDUs independientes cada 2 segundos en cada puerto troncal, saturando la CPU. **MSTP (802.1s)** resuelve esto agrupando VLANs en unas pocas **MST Instances (`MSTI`)** (por ejemplo, `MST 1` para VLANs `10–250` con Root en `CORE-1`, y `MST 2` para VLANs `251–500` con Root en `CORE-2`, mientras `MST 0 / IST` gestiona la topología interna y comunicación con otras regiones):

```cisco
! Configurar Región MSTP idéntica en CORE-1, CORE-2 y switches de acceso
Switch(config)# spanning-tree mode mst
Switch(config)# spanning-tree mst configuration
Switch(config-mst)# name CAMPUS_CORP
Switch(config-mst)# revision 1
Switch(config-mst)# instance 1 vlan 10-250
Switch(config-mst)# instance 2 vlan 251-500
Switch(config-mst)# exit

! Balanceo de carga determinista: CORE-1 es Root de MST 1 y secundario de MST 2
CORE1(config)# spanning-tree mst 0,1 priority 4096
CORE1(config)# spanning-tree mst 2 priority 8192

CORE2(config)# spanning-tree mst 2 priority 4096
CORE2(config)# spanning-tree mst 0,1 priority 8192
```

> **Regla crítica de MSTP:** El *hash* de la tabla de mapeo + `name` + `revision` viaja en cada BPDU MST. Si modificas una sola VLAN en `instance 1` de un único switch y olvidas actualizar el resto, ese switch quedará aislado en una región distinta y comunicará únicamente mediante `MST 0`!

## Matriz de Protecciones L2: El STP Toolkit Completo

Incluso con RSTP/MSTP bien configurados, un ataque malicioso o una fibra rota en un solo hilo puede colapsar la red L2. La siguiente matriz resume exactamente dónde aplicar cada protección y cómo reacciona el puerto:

| Protección | Dónde se Configura | Qué Evento Detecta | Estado del Puerto al Dispararse | ¿Auto-recuperable? |
| :--- | :--- | :--- | :--- | :--- |
| **PortFast** | Puertos hacia PCs/APs/Servidores | Transición de enlace físico | Salta directo a **Forwarding** | Sí |
| **BPDU Guard** | Puertos con PortFast (acceso) | Recepción de cualquier **BPDU** | **`err-disabled`** (apaga puerto) | No (salvo `errdisable recovery`) |
| **Root Guard** | Troncales hacia acceso / clientes | Recepción de BPDU **superior** (menor BID) | **`root-inconsistent`** (descarta datos) | **Sí** (al cesar BPDUs superiores) |
| **Loop Guard** | Puertos **Alternativos / Root** en trunks | Dejan de llegar BPDUs sin caer señal L1 | **`loop-inconsistent`** (bloqueado) | **Sí** (al volver BPDUs válidas) |
| **UDLD Aggressive** | Enlaces ópticos / troncales entre switches | Enlace físico unidireccional (TX roto) | **`err-disabled`** tras 8 sondas sin eco | No (requiere reparar fibra + rearmar) |
| **BPDU Filter** | Global (`default`) o Interfaz (peligroso) | Evita enviar BPDUs hacia hosts | Global: vuelve a STP normal si ve BPDU | Sí |

```cisco
! Plantilla recomendada de blindaje STP en switches de acceso y distribución
Switch(config)# spanning-tree portfast default
Switch(config)# spanning-tree portfast bpduguard default
Switch(config)# spanning-tree loopguard default
Switch(config)# udld aggressive

! En puertos troncales descendentes hacia switches de acceso o terceros:
Switch(config)# interface range GigabitEthernet0/10 - 12
Switch(config-if-range)# spanning-tree guard root

! Verificación completa de instancias MSTP y estados inconsistentes
Switch# show spanning-tree mst configuration
Switch# show spanning-tree inconsistentports
Switch# show udld neighbors
```

## Errores comunes

- **Activar simultáneamente Root Guard y Loop Guard en el mismo puerto:** En Cisco IOS son mutuamente excluyentes por interfaz; Root Guard va en puertos *Designated* mirando hacia switches subordinados, mientras Loop Guard protege puertos *Root* y *Alternate* que reciben BPDUs ascendentes.
- **Activar `spanning-tree portfast trunk` sin entender el riesgo:** Solo debe usarse en troncales hacia **servidores hipervisores (ESXi/KVM), routers Router-on-a-Stick o APs FlexConnect**, jamás hacia otro switch (donde provocaría bucles temporales).
- **Desactivar `BPDU Filter` en un puerto pensando que "solo silencia logs":** `spanning-tree bpdufilter enable` a nivel de interfaz desactiva la escucha de BPDUs entrantes, anulando la protección contra bucles en ese puerto.

## Checklist antes de avanzar

- [ ] Comparo **802.1D**, **PVST+**, **RSTP (802.1w)**, **Rapid PVST+** y **MSTP (802.1s)** por instancias y convergencia.
- [ ] Configuro una región **MSTP** sincronizando `name`, `revision` y `instance vlan` para balancear tráfico en núcleos grandes.
- [ ] Ubico correctamente **BPDU Guard** (acceso), **Root Guard** (troncales descendentes) y **Loop Guard / UDLD** (uplinks redundantes).
- [ ] Audito conflictos de Spanning Tree mediante `show spanning-tree inconsistentports` y `show spanning-tree mst`.

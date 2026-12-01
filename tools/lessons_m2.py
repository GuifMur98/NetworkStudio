# -*- coding: utf-8 -*-
"""
Lecciones del Módulo 2: Acceso a la Red (Switching)
"""

LESSONS_M2 = [
    {
        "filename": "01-vlans-y-trunking-8021q.md",
        "content": """---
title: "VLANs y enlaces troncales 802.1Q"
order: 1
duration: 40
objectives:
  - "Explicar qué es una VLAN y cómo segmenta los dominios de broadcast en capa 2."
  - "Configurar VLANs de acceso y enlaces troncales 802.1Q con VLAN nativa en switches Cisco."
examTopics: ["2.1", "2.2"]
lab: "lab-04-vlans-y-trunking"
quiz:
  - q: "¿Cuál es la función principal de una VLAN en un switch de capa 2?"
    options:
      - "Segmentar la red física en múltiples dominios de broadcast lógicos."
      - "Enrutar paquetes entre diferentes subredes automáticamente."
      - "Cifrar el tráfico de extremo a extremo sin necesidad de certificados."
      - "Reemplazar el protocolo Spanning Tree en enlaces troncales."
    answer: 0
    explain: "Una VLAN crea un límite de broadcast lógico; el tráfico de broadcast emitido en una VLAN no se propaga a las demás."
  - q: "¿Qué campo añade el protocolo IEEE 802.1Q a la trama Ethernet estándar?"
    options:
      - "Un encabezado IP de 20 bytes."
      - "Una etiqueta de 4 bytes (Tag) que incluye el VLAN ID de 12 bits y prioridad CoS."
      - "Un tráiler de autenticación MD5 de 16 bytes."
      - "Una dirección MAC de destino virtual de 6 bytes."
    answer: 1
    explain: "El estándar 802.1Q inserta un Tag de 4 bytes con 12 bits dedicados al VLAN ID (soportando hasta 4094 VLANs)."
  - q: "¿Cómo viajan las tramas de la VLAN nativa a través de un enlace troncal 802.1Q por defecto?"
    options:
      - "Con una etiqueta especial de prioridad 7."
      - "Cifradas mediante 3DES."
      - "Sin etiqueta (Untagged)."
      - "Son descartadas automáticamente por el switch receptor."
    answer: 2
    explain: "Por defecto en 802.1Q, las tramas de la VLAN nativa se envían sin etiqueta para compatibilidad con dispositivos legacy."
  - q: "¿Qué comando deshabilita la negociación dinámica de troncales (DTP) en una interfaz?"
    options:
      - "switchport nonegotiate"
      - "no switchport trunk"
      - "spanning-tree bpdufilter enable"
      - "switchport mode bypass"
    answer: 0
    explain: "switchport nonegotiate desactiva el envío de tramas Dynamic Trunking Protocol (DTP) en el puerto."
---

## Para qué sirve este tema

En una red de área local plana sin segmentación, cada trama de broadcast (como una petición ARP o DHCP) es inundada a través de todos los puertos del switch. A medida que la cantidad de dispositivos crece, las tormentas de broadcast consumen ciclos de CPU de todos los hosts y saturan el ancho de banda. 

Las **VLANs (Virtual Local Area Networks)** solucionan este problema dividiendo un switch físico en múltiples switches lógicos independientes. Cada VLAN representa un dominio de broadcast separado y una subred IP única. Los enlaces troncales (*trunks*) permiten transportar el tráfico de múltiples VLANs a través de un solo cable físico interconectando switches.

## Arquitectura de VLANs y Rangos

Cisco IOS clasifica las VLANs en dos rangos:

| Rango de VLAN | IDs | Características y Almacenamiento |
|---|---|---|
| Rango Normal | 1 – 1005 | Se almacenan en la memoria Flash en el archivo `vlan.dat`. Las VLANs 1002–1005 están reservadas para Token Ring/FDDI. |
| Rango Extendido | 1006 – 4094 | Utilizadas en redes de proveedores y centros de datos. En switches Catalyst modernos se guardan en la `running-config`. |

La **VLAN 1** es la VLAN predeterminada de fábrica en todos los switches Cisco: todos los puertos pertenecen a ella por defecto, transporta tráfico de control de protocolos como CDP, VTP y PAgP, y no se puede borrar ni renombrar.

## Etiquetado 802.1Q en Enlaces Troncales

Un enlace de acceso transporta tráfico de una única VLAN y entrega tramas normales sin etiquetar a los dispositivos finales. En cambio, un enlace troncal (*Trunk*) agrega una etiqueta de 4 bytes según el estándar **IEEE 802.1Q**:

- **TPID (Tag Protocol Identifier)**: 2 bytes con valor `0x8100` indicando formato 802.1Q.
- **TCI (Tag Control Information)**:
  - **PCP / CoS**: 3 bits para prioridad de Calidad de Servicio (QoS).
  - **DEI**: 1 bit para elegibilidad de descarte.
  - **VLAN ID (VID)**: 12 bits que identifican la VLAN (valores de 1 a 4094).

```text
Trama Ethernet Estándar:
[ Dest MAC (6B) ] [ Src MAC (6B) ] [ EtherType (2B) ] [ Payload (46-1500B) ] [ FCS (4B) ]

Trama Etiquetada 802.1Q:
[ Dest MAC (6B) ] [ Src MAC (6B) ] [ 802.1Q Tag (4B) ] [ EtherType (2B) ] [ Payload ] [ FCS ]
                                   |-> TPID (0x8100) + CoS (3b) + VID (12b)
```

## Configuración en Cisco IOS

Para configurar puertos de acceso y troncales con buenas prácticas de seguridad:

```text
! Creación de VLANs
Switch(config)# vlan 10
Switch(config-vlan)# name Ventas
Switch(config-vlan)# vlan 20
Switch(config-vlan)# name Ingenieria
Switch(config-vlan)# vlan 99
Switch(config-vlan)# name Gestion_Nativa
Switch(config-vlan)# exit

! Configuración de puerto de acceso hacia una PC
Switch(config)# interface GigabitEthernet0/1
Switch(config-if)# description PC Usuario Ventas
Switch(config-if)# switchport mode access
Switch(config-if)# switchport access vlan 10
Switch(config-if)# switchport nonegotiate
Switch(config-if)# exit

! Configuración de enlace troncal entre switches
Switch(config)# interface GigabitEthernet0/0
Switch(config-if)# description Troncal hacia Switch Distribucion
Switch(config-if)# switchport trunk encapsulation dot1q
Switch(config-if)# switchport mode trunk
Switch(config-if)# switchport trunk native vlan 99
Switch(config-if)# switchport trunk allowed vlan 10,20,99
Switch(config-if)# switchport nonegotiate
Switch(config-if)# exit
```

## Comandos de Verificación Clave

```text
Switch# show vlan brief
Switch# show interfaces trunk
Switch# show interfaces GigabitEthernet0/0 switchport
```

## Errores comunes

- **Discrepancia de VLAN Nativa (Native VLAN Mismatch)**: Si el Switch A tiene como nativa la VLAN 99 y el Switch B tiene la VLAN 1, los switches mostrarán mensajes de error de CDP de inmediato y el tráfico de una VLAN se filtrará hacia la otra provocando fugas de seguridad.
- **Olvidar incluir la VLAN en la lista permitida (`allowed vlan`)**: Si ejecutas `switchport trunk allowed vlan 10` sobrescribes toda la lista anterior; para añadir debes usar `switchport trunk allowed vlan add 20`.
- **Esperar comunicación entre VLANs sin router**: Dos PCs conectadas al mismo switch en VLANs diferentes no pueden comunicarse entre sí sin un dispositivo de Capa 3 (Router o Switch L3 con SVI).

## Checklist antes de avanzar

- [ ] Comprendo la diferencia entre un puerto Access (sin tag) y un puerto Trunk (con tag 802.1Q).
- [ ] Sé cómo configurar y verificar VLANs con `show vlan brief`.
- [ ] Sé cómo cambiar la VLAN nativa y restringir las VLANs permitidas con `switchport trunk allowed vlan`.
- [ ] Entiendo los riesgos de seguridad de la VLAN 1 y por qué se recomienda deshabilitar DTP con `switchport nonegotiate`.
"""
    },

    {
        "filename": "02-enrutamiento-inter-vlan.md",
        "content": """---
title: "Enrutamiento Inter-VLAN: Router-on-a-Stick y SVIs"
order: 2
duration: 45
objectives:
  - "Configurar enrutamiento inter-VLAN mediante arquitectura Router-on-a-Stick con subinterfaces 802.1Q."
  - "Configurar interfaces virtuales de switch (SVI) en switches multicapa de capa 3."
examTopics: ["2.1", "2.2", "3.1"]
lab: "lab-05-enrutamiento-inter-vlan"
quiz:
  - q: "¿Por qué la interfaz física de un router en Router-on-a-Stick no lleva dirección IP asignada?"
    options:
      - "Porque el direccionamiento IP se asigna a las subinterfaces virtuales 802.1Q."
      - "Porque los routers Cisco no admiten IP en interfaces GigabitEthernet."
      - "Porque el switch bloquea el puerto con Spanning Tree."
      - "Porque solo admite paquetes de broadcast."
    answer: 0
    explain: "La interfaz física actúa como troncal portador; las IPs de default gateway se configuran en subinterfaces virtuales (ej. Gi0/0.10)."
  - q: "¿Qué comando activa la capacidad de enrutamiento en un switch multicapa Cisco Catalyst?"
    options:
      - "ip routing"
      - "router enable"
      - "switchport routing"
      - "no switchport l2"
    answer: 0
    explain: "El comando global ip routing habilita el motor de reenvío de capa 3 en un switch multicapa."
  - q: "¿Qué es una SVI (Switch Virtual Interface) en un switch de capa 3?"
    options:
      - "Una interfaz lógica de capa 3 asociada a una VLAN que actúa como default gateway para dicha VLAN."
      - "Un puerto físico Ethernet configurado a 10 Gbps."
      - "Un túnel VPN IPsec entre dos switches."
      - "Un puerto de consola virtual para sesiones Telnet."
    answer: 0
    explain: "Una SVI (ej. interface Vlan10) proporciona una dirección IP de gateway para los hosts de esa VLAN directamente en el switch."
  - q: "¿Qué comando convierte un puerto físico de switch de Capa 2 en un Routed Port de Capa 3?"
    options:
      - "no switchport"
      - "switchport mode routed"
      - "ip enable"
      - "routed-port enable"
    answer: 0
    explain: "El comando no switchport desactiva la conmutación de capa 2 en el puerto físico, permitiéndole recibir una dirección IP directa."
---

## Para qué sirve este tema

Las VLANs segmentan el tráfico en la capa 2, impidiendo deliberadamente que los hosts de una VLAN se comuniquen directamente con los de otra. Para permitir que usuarios de la VLAN de Ventas envíen correos o consulten servidores en la VLAN de Finanzas o la DMZ, es obligatorio el **enrutamiento inter-VLAN en capa 3**.

Existen dos arquitecturas predominantes para resolver esto:
1. **Router-on-a-Stick (ROAS)**: Utiliza un router externo conectado por un enlace troncal al switch de acceso.
2. **Switching Multicapa (Capa 3 con SVIs)**: Realiza el enrutamiento a velocidad de cable (*wire-speed*) directamente en el hardware ASIC del switch de distribución o núcleo.

## Arquitectura Router-on-a-Stick (ROAS)

En ROAS, una sola interfaz física del router (por ejemplo `Gi0/0`) se conecta a un puerto troncal del switch. La interfaz física se divide lógicamente en **subinterfaces** (ej. `Gi0/0.10`, `Gi0/0.20`), cada una asociada a un VLAN ID con el comando `encapsulation dot1Q <vlan>` y configurada con la dirección IP que sirve de *default gateway* para esa subred.

```text
                  [      Router R1      ]
                         | Gi0/0 (Trunk 802.1Q)
                  [     Switch SW1      ]
                     /              \\
          Gi0/1 (VLAN 10)         Gi0/2 (VLAN 20)
                   /                  \\
           [ PC1 (Ventas) ]     [ PC2 (Finanzas) ]
```

### Configuración de Router-on-a-Stick

```text
! En el Switch:
Switch(config)# interface GigabitEthernet0/0
Switch(config-if)# switchport trunk encapsulation dot1q
Switch(config-if)# switchport mode trunk
Switch(config-if)# no shutdown

! En el Router:
Router(config)# interface GigabitEthernet0/0
Router(config-if)# description Enlace Trunk hacia Switch
Router(config-if)# no ip address
Router(config-if)# no shutdown
Router(config-if)# exit

Router(config)# interface GigabitEthernet0/0.10
Router(config-subif)# description Gateway VLAN 10 (Ventas)
Router(config-subif)# encapsulation dot1Q 10
Router(config-subif)# ip address 192.168.10.1 255.255.255.0

Router(config)# interface GigabitEthernet0/0.20
Router(config-subif)# description Gateway VLAN 20 (Finanzas)
Router(config-subif)# encapsulation dot1Q 20
Router(config-subif)# ip address 192.168.20.1 255.255.255.0
```

## Enrutamiento Multicapa con SVIs

En redes modernas de campus empresarial, el enrutamiento se traslada a los switches de distribución o núcleo utilizando **SVIs (Switch Virtual Interfaces)**. Las ventajas son colosales: el tráfico no viaja a un router externo, el rendimiento alcanza decenas de gigabits por segundo sin cuellos de botella y se reduce la latencia.

```text
! Habilitar enrutamiento global en el Switch Multicapa
MLS(config)# ip routing

! Crear las VLANs y sus interfaces virtuales SVI
MLS(config)# vlan 10
MLS(config-vlan)# vlan 20
MLS(config-vlan)# exit

MLS(config)# interface Vlan 10
MLS(config-if)# description Gateway SVI VLAN 10
MLS(config-if)# ip address 192.168.10.1 255.255.255.0
MLS(config-if)# no shutdown

MLS(config)# interface Vlan 20
MLS(config-if)# description Gateway SVI VLAN 20
MLS(config-if)# ip address 192.168.20.1 255.255.255.0
MLS(config-if)# no shutdown
```

### Routed Ports en Switches L3

Para conectar un switch de capa 3 directamente a otro router o firewall sin asociarlo a ninguna VLAN de switching, el puerto se transforma en un **puerto enrutado**:

```text
MLS(config)# interface GigabitEthernet0/0
MLS(config-if)# no switchport
MLS(config-if)# ip address 10.0.0.1 255.255.255.252
MLS(config-if)# no shutdown
```

## Errores comunes

- **Olvidar encender la interfaz física del router en ROAS**: Si `Gi0/0` está en estado `administratively down`, todas sus subinterfaces permanecerán caídas automáticamente.
- **Error en el comando `encapsulation dot1Q`**: Si ingresas la IP antes del comando de encapsulación, Cisco IOS rechazará el comando con error. La sintaxis exige primero `encapsulation dot1Q <vlan>` y después `ip address`.
- **Olvidar `ip routing` en switches multicapa**: En muchos switches Catalyst el comando `ip routing` viene desactivado por defecto. Si no lo ejecutas, el switch aprenderá las SVIs pero no conmutará paquetes entre ellas.

## Checklist antes de avanzar

- [ ] Sé cómo crear y configurar subinterfaces con `encapsulation dot1Q`.
- [ ] Entiendo cómo viaja la trama etiquetada desde el switch hasta el router y cómo regresa con la nueva etiqueta.
- [ ] Sé cómo configurar un switch multicapa con `ip routing` y crear SVIs (`interface VlanX`).
- [ ] Sé cómo transformar un puerto de switch en puerto de capa 3 con `no switchport`.
"""
    },

    {
        "filename": "03-spanning-tree-protocol.md",
        "content": """---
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

## Errores comunes

- **Conectar switches entre sí con PortFast activado sin BPDU Guard**: Puede generar un bucle instantáneo antes de que STP logre detectar la topología.
- **Dejar la prioridad por defecto (32768) en todos los switches**: Provoca que el Root Bridge se elija por la dirección MAC más baja, que suele pertenecer al switch más antiguo o menos potente de la empresa.
- **Inconsistencia de modo STP**: Mezclar switches en modo PVST clásico con switches en Rapid-PVST puede degradar la convergencia a los tiempos lentos de 802.1D (50 segundos).

## Checklist antes de avanzar

- [ ] Entiendo cómo se calcula el Bridge ID (Prioridad + Sys-ID-Ext + MAC).
- [ ] Sé cómo interpretar los roles de puerto: Root Port, Designated Port y Alternate Port.
- [ ] Sé cómo configurar `spanning-tree vlan X priority` en múltiplos de 4096.
- [ ] Sé aplicar `spanning-tree portfast` y `bpduguard enable` para proteger el acceso.
"""
    },

    {
        "filename": "04-etherchannel-lacp-pagp.md",
        "content": """---
title: "EtherChannel: Agregación de enlaces (LACP y PAgP)"
order: 4
duration: 40
objectives:
  - "Explicar los beneficios de la agregación de enlaces lógicos (balanceo de carga y redundancia)."
  - "Configurar y diagnosticar EtherChannels basados en el estándar IEEE 802.3ad (LACP)."
examTopics: ["2.3"]
lab: "lab-07-etherchannel-lacp"
quiz:
  - q: "¿Cuál es la principal ventaja de utilizar un EtherChannel frente a enlaces redundantes individuales?"
    options:
      - "STP ve el grupo de enlaces como un único puerto lógico y no bloquea enlaces redundantes."
      - "Aumenta la longitud máxima del cable de cobre de 100 metros a 500 metros."
      - "Permite conectar interfaces Ethernet directamente a líneas telefónicas analógicas."
      - "Elimina la necesidad de usar VLANs en el switch."
    answer: 0
    explain: "Al agrupar los enlaces en un Port-Channel, STP trata todo el haz como una sola interfaz lógica, aprovechando el ancho de banda total."
  - q: "¿Qué protocolo de agregación de enlaces es un estándar abierto de la industria (IEEE)?"
    options:
      - "LACP (IEEE 802.3ad / 802.1AX)"
      - "PAgP (Port Aggregation Protocol)"
      - "DTP (Dynamic Trunking Protocol)"
      - "VTP (VLAN Trunking Protocol)"
    answer: 0
    explain: "LACP es el estándar abierto IEEE 802.3ad/802.1AX, interoperable entre fabricantes. PAgP es propietario de Cisco."
  - q: "¿Qué combinación de modos LACP NO logra formar un EtherChannel?"
    options:
      - "Passive en un extremo y Passive en el otro extremo."
      - "Active en un extremo y Active en el otro."
      - "Active en un extremo y Passive en el otro."
      - "Todas las combinaciones anteriores forman canal exitosamente."
    answer: 0
    explain: "Si ambos extremos se configuran en modo 'passive', ninguno inicia la transmisión de paquetes LACP y el canal no se establece."
  - q: "¿Cuántos enlaces físicos activos permite agrupar un EtherChannel LACP estándar?"
    options:
      - "Hasta 8 enlaces activos (y hasta 8 enlaces adicionales en espera)."
      - "Hasta 2 enlaces como máximo."
      - "Hasta 32 enlaces."
      - "Ilimitados."
    answer: 0
    explain: "LACP permite agrupar hasta 16 interfaces, de las cuales hasta 8 están activas simultáneamente y 8 en reserva (hot standby)."
---

## Para qué sirve este tema

Si conectas dos switches mediante dos o tres cables Ethernet para aumentar la velocidad, Spanning Tree detectará un bucle de Capa 2 y bloqueará todos los enlaces excepto uno, desperdiciando el ancho de banda contratado.

La tecnología **EtherChannel** permite combinar múltiples enlaces físicos Ethernet (FastEthernet, Gigabit o 10G) en un único **enlace lógico denominado Port-Channel**. Para Spanning Tree, el Port-Channel es un solo puerto con mayor ancho de banda agregado y tolerancia a fallos: si un cable físico del grupo se corta, el tráfico se redistribuye entre los cables restantes en milisegundos sin que STP sufra una reconvergencia.

## Protocolos de Negociación

| Característica | LACP (Link Aggregation Control Protocol) | PAgP (Port Aggregation Protocol) |
|---|---|---|
| Estándar | IEEE 802.3ad / IEEE 802.1AX (Abierto) | Propietario de Cisco |
| Modos | **Active** (inicia negociación) / **Passive** (espera pasiva) | **Desirable** (inicia) / **Auto** (espera pasiva) |
| Compatibilidad | Universal (Cisco, Linux, Windows, servidores, Fortinet) | Solo equipos Cisco |
| Enlaces Máximos | 16 (8 activos + 8 standby) | 8 activos |

También existe el modo **On** (manual sin protocolo), pero no se recomienda en entornos de producción porque si un extremo sufre una falla de software o mala configuración, se pueden generar bucles de capa 2 silenciosos.

```text
Combinaciones válidas para formar canal:
- LACP: Active <--> Active (SÍ)
- LACP: Active <--> Passive (SÍ)
- LACP: Passive <--> Passive (NO - ambos esperan)
- PAgP: Desirable <--> Desirable (SÍ)
- PAgP: Desirable <--> Auto (SÍ)
- PAgP: Auto <--> Auto (NO)
```

## Requisitos Estrictos de Compatibilidad

Para que las interfaces físicas se agrupen con éxito en un Port-Channel, todos los puertos miembros deben coincidir en:
1. **Velocidad y Dúplex**: Todos deben ser de la misma velocidad (ej. 1 Gbps Full-Duplex).
2. **Modo de Switchport**: Todos Access en la misma VLAN, o todos Trunk.
3. **Parámetros de Trunk**: Misma VLAN Nativa y exactamente la misma lista de VLANs permitidas (`allowed vlan`).
4. **Costo de STP y configuraciones de seguridad**: Parámetros idénticos.

## Configuración Paso a Paso en Cisco IOS (LACP)

```text
! 1. Restablecer puertos físicos a valores limpios por defecto
Switch(config)# default interface range GigabitEthernet0/1 - 2

! 2. Asignar los puertos físicos al grupo de canal LACP
Switch(config)# interface range GigabitEthernet0/1 - 2
Switch(config-if-range)# channel-group 1 mode active
Switch(config-if-range)# no shutdown
Switch(config-if-range)# exit

! 3. Configurar la interfaz lógica Port-Channel 1
Switch(config)# interface Port-channel 1
Switch(config-if)# description EtherChannel Trunk hacia Switch Distribucion
Switch(config-if)# switchport trunk encapsulation dot1q
Switch(config-if)# switchport mode trunk
Switch(config-if)# switchport trunk native vlan 99
Switch(config-if)# switchport trunk allowed vlan 10,20,99
Switch(config-if)# no shutdown
```

## Comandos de Verificación Esenciales

```text
Switch# show etherchannel summary
Switch# show interfaces port-channel 1
Switch# show etherchannel port-channel
```

En la salida de `show etherchannel summary`, busca los indicadores clave:
- **(SU)**: Layer 2, In Use (operando correctamente).
- **(P)**: Port bundled in port-channel (puerto físico agrupado y transmitiendo tráfico).

## Errores comunes

- **Configurar parámetros de trunk en los puertos físicos en lugar del Port-Channel**: Siempre debes aplicar la configuración al `interface Port-channel X`; el switch la replicará a los puertos miembros.
- **Discrepancia en las VLANs permitidas**: Si Gi0/1 permite VLAN 10,20 y Gi0/2 permite VLAN 10, el puerto entrará en estado suspendido `(s)`.
- **Modos incompatibles**: Mezclar `mode desirable` (PAgP) en un extremo y `mode active` (LACP) en el otro nunca formará un canal.

## Checklist antes de avanzar

- [ ] Comprendo la diferencia entre LACP (Active/Passive) y PAgP (Desirable/Auto).
- [ ] Conozco los requisitos de compatibilidad (velocidad, duplex, modo de switchport, VLANs).
- [ ] Sé interpretar los flags de `show etherchannel summary` (`SU`, `P`, `D`).
- [ ] Entiendo cómo EtherChannel balancea la carga utilizando hashes de direcciones MAC o IP.
"""
    },

    {
        "filename": "05-protocolos-cdp-lldp.md",
        "content": """---
title: "Protocolos de descubrimiento: CDP y LLDP"
order: 5
duration: 35
objectives:
  - "Configurar y verificar Cisco Discovery Protocol (CDP) y Link Layer Discovery Protocol (LLDP)."
  - "Utilizar la información de vecinos para diagnosticar fallas de cableado y mapear topologías de red."
examTopics: ["2.5"]
lab: "lab-08-descubrimiento-cdp-lldp"
quiz:
  - q: "¿En qué capa del modelo OSI operan los protocolos CDP y LLDP?"
    options:
      - "Capa 2 (Enlace de datos)."
      - "Capa 3 (Red)."
      - "Capa 4 (Transporte)."
      - "Capa 7 (Aplicación)."
    answer: 0
    explain: "Operan en Capa 2; no requieren que los equipos compartan la misma subred IP ni que tengan IP configurada para descubrirse."
  - q: "¿Cuál es el comando global para habilitar LLDP en un switch o router Cisco?"
    options:
      - "lldp run"
      - "enable lldp"
      - "lldp enable"
      - "service lldp"
    answer: 0
    explain: "El comando de configuración global lldp run activa el proceso del protocolo LLDP en el equipo."
  - q: "¿Por qué motivo de seguridad se recomienda deshabilitar CDP y LLDP en puertos de acceso orientados a usuarios finales?"
    options:
      - "Porque transmiten en texto claro información sensible como modelo de equipo, versión de IOS, IPs y capacidades."
      - "Porque provocan bucles de conmutación de capa 2."
      - "Porque consumen el 50% del ancho de banda del puerto."
      - "Porque deshabilitan automáticamente el cortafuegos del router."
    answer: 0
    explain: "Un atacante conectado a un puerto con CDP/LLDP activo puede interceptar las tramas y conocer el sistema operativo, modelo y direccionamiento exacto."
  - q: "¿Qué comando muestra la dirección IP de gestión del equipo vecino en CDP?"
    options:
      - "show cdp neighbors detail"
      - "show cdp arp"
      - "show ip cdp"
      - "show cdp interface"
    answer: 0
    explain: "show cdp neighbors detail (o show cdp entry <nombre>) muestra la dirección de red IPv4/IPv6, versión de software y capacidades del vecino."
---

## Para qué sirve este tema

Cuando un ingeniero de redes llega a una empresa nueva o atiende un incidente de caída de red, rara vez cuenta con diagramas topológicos actualizados. Los **protocolos de descubrimiento de vecinos de Capa 2** son la herramienta fundamental para descubrir la infraestructura conectada equipo por equipo.

Permiten identificar qué switch está conectado al puerto Gi0/0 de nuestro router, qué puerto remoto se utilizó, qué modelo de hardware es, qué versión de software ejecuta y cuál es su dirección IP de administración, todo sin necesidad de consultar documentación previa.

## Comparativa: CDP vs LLDP

| Característica | CDP (Cisco Discovery Protocol) | LLDP (Link Layer Discovery Protocol) |
|---|---|---|
| Estatus | Propietario de Cisco | Estándar abierto IEEE 802.1AB |
| Estado por defecto | Habilitado globalmente en equipos Cisco | Generalmente deshabilitado en Cisco |
| Temporizadores por defecto | Hello: 60 seg / Holdtime: 180 seg | Hello: 30 seg / Holdtime: 120 seg |
| Información provista | Hostname, IPs, plataforma, capacidades, puerto remoto, VTP domain, Native VLAN | Chasis ID, Port ID, capacidades, nombre del sistema, descripción de puerto |
| Extensiones | Integración con teléfonos IP de Cisco | LLDP-MED (Media Endpoint Discovery para VoIP/PoE) |

## Configuración y Control

### Configuración de CDP

```text
! Habilitar o deshabilitar globalmente
Router(config)# cdp run
Router(config)# no cdp run

! Deshabilitar en un puerto específico (ej. puerto hacia Internet o PC de usuario)
Router(config)# interface GigabitEthernet0/1
Router(config-if)# no cdp enable
```

### Configuración de LLDP

```text
! Habilitar LLDP globalmente
Switch(config)# lldp run

! Control granular por interfaz
Switch(config)# interface GigabitEthernet0/0
Switch(config-if)# lldp transmit
Switch(config-if)# lldp receive
```

## Interpretación de Comandos de Diagnóstico

### Salida de `show cdp neighbors`

```text
Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge
                  S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone

Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID
SW1.cisco.com    Gig 0/0           142              S I   WS-C2960- Gig 0/1
R2               Gig 0/1           165            R S I   C1100-8P  Gig 0/0
```

- **Device ID**: Nombre del equipo vecino.
- **Local Intrfce**: El puerto de *nuestro* equipo donde está conectado el cable.
- **Capability**: `R` (Router), `S` (Switch).
- **Platform**: Modelo del equipo de Cisco.
- **Port ID**: El puerto del *equipo vecino* donde se insertó el cable.

Para obtener la dirección IP del vecino:
```text
Router# show cdp neighbors detail
```

## Errores comunes

- **Esperar ver vecinos detrás de un switch no administrable**: CDP y LLDP no son enrutables ni cruzan bridges que descarten tramas de multicast de capa 2 (`01:00:0c:cc:cc:cc` para CDP y `01:80:c2:00:00:0e` para LLDP).
- **Olvidar encender la interfaz**: Si la interfaz física está en `down`, no emitirá ni recibirá tramas de descubrimiento.
- **Dejar CDP activo hacia proveedores de Internet (WAN)**: Anuncia tu infraestructura al proveedor innecesariamente.

## Checklist antes de avanzar

- [ ] Sé cómo interpretar las columnas de `show cdp neighbors` y `show lldp neighbors`.
- [ ] Conozco el comando `show cdp neighbors detail` para obtener direcciones IP de gestión.
- [ ] Sé habilitar y deshabilitar CDP y LLDP de forma global y por interfaz.
- [ ] Comprendo el concepto de LLDP-MED para aprovisionamiento de teléfonos VoIP y PoE.
"""
    },

    {
        "filename": "06-fundamentos-wireless-wlc.md",
        "content": """---
title: "Fundamentos de redes inalámbricas (WLAN y WLC)"
order: 6
duration: 45
objectives:
  - "Describir los principios de RF, bandas de 2.4 GHz, 5 GHz y 6 GHz, canales y estándares 802.11."
  - "Comparar arquitecturas de Access Points autónomos vs basados en controlador (WLC y CAPWAP)."
examTopics: ["2.6", "2.7", "2.8", "2.9"]
quiz:
  - q: "¿Cuál es una desventaja notable de la banda inalámbrica de 2.4 GHz respecto a la de 5 GHz?"
    options:
      - "Solo tiene 3 canales no superpuestos (1, 6 y 11) y sufre mayor congestión e interferencia."
      - "No puede atravesar paredes de cartón yeso."
      - "Requiere antenas parabólicas de microondas obligatorias."
      - "No es compatible con ningún dispositivo móvil actual."
    answer: 0
    explain: "La banda de 2.4 GHz solo cuenta con tres canales sin interferencia (1, 6 y 11) y tiene menor espectro disponible que 5 GHz y 6 GHz."
  - q: "¿Qué protocolo de túnel utilizan los APs Lightweight para comunicarse y reenviar tráfico al WLC?"
    options:
      - "CAPWAP (Control and Provisioning of Wireless Access Points)"
      - "GRE (Generic Routing Encapsulation)"
      - "IPsec ESP"
      - "L2TPv3"
    answer: 0
    explain: "CAPWAP encapsula tanto el plano de control (UDP 5246) como el plano de datos (UDP 5247) entre los APs y el WLC."
  - q: "¿Cuál es la función de la arquitectura Split-MAC en redes Wi-Fi empresariales?"
    options:
      - "Divide las funciones MAC: el AP maneja funciones en tiempo real (beacons, ACKs) y el WLC maneja gestión y autenticación."
      - "Divide la dirección MAC de los clientes en dos direcciones IP."
      - "Asigna dos tarjetas de red a cada teléfono móvil."
      - "Elimina el cifrado WPA3."
    answer: 0
    explain: "Split-MAC reparte tareas: las funciones inmediatas de RF las ejecuta el AP ligero, y las funciones de política, roaming y autenticación residen en el WLC."
  - q: "¿Qué mecanismo de seguridad inalámbrico empresarial utiliza un servidor RADIUS para autenticación 802.1X?"
    options:
      - "WPA2 / WPA3 Enterprise"
      - "WPA2 Personal (Pre-Shared Key)"
      - "WEP de 64 bits"
      - "Open System Authentication"
    answer: 0
    explain: "WPA Enterprise emplea autenticación 802.1X con credenciales individuales validadas contra un servidor RADIUS (ej. Cisco ISE)."
---

## Para qué sirve este tema

Las redes inalámbricas (WLAN) son hoy el método principal de conectividad de los usuarios en empresas, universidades y hospitales. Para el examen CCNA, un ingeniero debe dominar la física de radiofrecuencia (RF), los estándares IEEE 802.11 y las arquitecturas de gestión centralizada mediante **Controladores Inalámbricos (WLC - Wireless LAN Controllers)**.

## Radiofrecuencia y Bandas de Frecuencia

| Banda | Rango de Frecuencia | Canales sin superposición | Alcance vs Velocidad |
|---|---|---|---|
| **2.4 GHz** | 2.400 – 2.4835 GHz | Solo 3 canales: **1, 6 y 11** (en América) | Mayor alcance, mejor penetración de paredes, pero muy congestionada (Bluetooth, microondas). |
| **5 GHz** | 5.150 – 5.850 GHz | Hasta **24 canales** de 20 MHz | Menor alcance, mayor absorción por obstáculos, pero altísima velocidad y menor interferencia. |
| **6 GHz (Wi-Fi 6E/7)** | 5.925 – 7.125 GHz | Hasta **59 canales** de 20 MHz | Ancho de banda masivo sin interferencia de dispositivos heredados. |

```text
Canales en 2.4 GHz (ancho de 22 MHz espaciados cada 5 MHz):
[ Canal 1 ]     [ Canal 6 ]     [ Canal 11 ]  <--- Únicos 3 canales que no interfieren entre sí
```

## Estándares IEEE 802.11

- **802.11b / 802.11g**: Tecnologías legacy en 2.4 GHz (11 Mbps y 54 Mbps).
- **802.11n (Wi-Fi 4)**: Introduce MIMO (múltiples antenas) y opera en 2.4 y 5 GHz (hasta 600 Mbps).
- **802.11ac (Wi-Fi 5)**: Opera exclusivamente en 5 GHz, agrega canales de 80 y 160 MHz y MU-MIMO en downstream (hasta 6.9 Gbps).
- **802.11ax (Wi-Fi 6 / 6E)**: Introduce **OFDMA** (múltiples usuarios por canal), Target Wake Time (TWT para IoT) y opera en 2.4, 5 y 6 GHz.

## Arquitecturas de Access Points: Autónomos vs Lightweight

### 1. APs Autónomos (*Standalone*)
Cada AP es una entidad independiente que debe configurarse uno por uno (SSID, contraseñas, VLANs, canales de radio). Es inviable en campus corporativos con cientos de APs porque no admite roaming fluido ni gestión unificada de RF.

### 2. APs Ligeros (*Lightweight APs - LAP*) y WLC
Los APs no tienen configuración local. Al encenderse, obtienen una IP por DHCP, descubren al controlador inalámbrico (WLC) y establecen dos túneles cifrados mediante **CAPWAP (RFC 5415)**:
- **Túnel de Control CAPWAP**: Puerto UDP **5246** (cifrado con DTLS).
- **Túnel de Datos CAPWAP**: Puerto UDP **5247** (transporta las tramas de los usuarios hacia el WLC).

```text
[ Cliente Wi-Fi ] ~~~ RF ~~~ [ Lightweight AP ] ======= Túnel CAPWAP ======= [ WLC ] ---> Red Cableada / Core
```

### Arquitectura Split-MAC
- **Funciones en el AP (Real-Time MAC)**: Tramas Beacon, sondeo de tramas (probe request/response), acuses de recibo (ACKs), encriptación/desencriptación de capa física.
- **Funciones en el WLC (Management MAC)**: Autenticación 802.1X, gestión de movilidad y *roaming* sin interrupción, políticas de calidad de servicio (QoS), traducción de tramas 802.11 a 802.3 Ethernet y asignación dinámica de canales y potencia (RRM - Radio Resource Management).

## Modos de Operación de APs Cisco

- **Local Mode (por defecto)**: Todo el tráfico de clientes se encapsula por CAPWAP y se envía al WLC.
- **FlexConnect**: Diseñado para sucursales remotas conectadas por enlaces WAN lentos. Si el enlace WAN al WLC cae, el AP conmuta el tráfico localmente sin desconectar a los usuarios.
- **Monitor / Sniffer**: El AP no atiende clientes; se dedica a capturar paquetes de RF o buscar fuentes de interferencia.
- **Rogue Detector**: Escucha tráfico cableado e inalámbrico para detectar APs no autorizados (*Rogue APs*).

## Seguridad Inalámbrica

- **WPA2-Personal (PSK)**: Clave precompartida única para todos los usuarios.
- **WPA2/WPA3-Enterprise (802.1X / EAP)**: Cada usuario se autentica con su nombre de usuario y contraseña individual o certificado digital validado contra un servidor **RADIUS** (como Cisco ISE).
- **WPA3**: Introduce **SAE (Simultaneous Authentication of Equals)** eliminando vulnerabilidades a ataques de diccionario offline y forzando cifrado de 192 bits en enterprise.

## Errores comunes

- **Configurar canales superpuestos en 2.4 GHz (ej. canales 2, 3 o 4)**: Provoca colisiones masivas por interferencia de canal adyacente. En 2.4 GHz solo se deben planificar celdas con canales 1, 6 y 11.
- **Creer que el AP Lightweight almacena configuraciones de SSID**: Si un LAP pierde conectividad con el WLC en modo Local, deja de emitir beacons y los usuarios pierden conexión de inmediato.

## Checklist antes de avanzar

- [ ] Conozco las diferencias entre las bandas de 2.4 GHz, 5 GHz y 6 GHz.
- [ ] Entiendo el concepto de Split-MAC y qué tareas realiza el AP vs el WLC.
- [ ] Conozco los puertos UDP de CAPWAP (5246 control y 5247 datos).
- [ ] Sé cómo opera WPA2/WPA3 Enterprise con autenticación 802.1X y servidores RADIUS.
"""
    }
]

---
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

## VLAN de Voz (Voice VLAN), Negociación DTP y Riesgos de VTP (CCNA 2.1 / 2.2)

En campus empresariales modernos, un teléfono IP corporativo suele conectarse en cadena (*daisy-chain*) entre el switch y la PC del usuario usando un único puerto físico. Para aislar la telefonía VoIP y aplicarle prioridad QoS sin malgastar bocas de switch, se configura una **Access VLAN** para datos y una **Voice VLAN** separada:

```cisco
Switch(config)# vlan 150
Switch(config-vlan)# name VOZ_IP
Switch(config)# interface GigabitEthernet0/5
Switch(config-if)# switchport mode access
Switch(config-if)# switchport access vlan 10
Switch(config-if)# switchport voice vlan 150
Switch(config-if)# spanning-tree portfast
```

Internamente, el switch negocia con el teléfono IP mediante **CDP o LLDP-MED** para que el teléfono envíe su tráfico VoIP **etiquetado con 802.1Q** (`VID 150`, `CoS 5`), mientras las tramas de la PC atraviesan el teléfono **sin etiqueta** hacia la VLAN `10`.

### Matriz de Negociación DTP (Dynamic Trunking Protocol)

| Switch Local \ Remoto | `dynamic auto` | `dynamic desirable` | `trunk` | `access` |
| :--- | :--- | :--- | :--- | :--- |
| **`dynamic auto`** | Access | **Trunk** | **Trunk** | Access |
| **`dynamic desirable`** | **Trunk** | **Trunk** | **Trunk** | Access |
| **`trunk`** | **Trunk** | **Trunk** | **Trunk** | *Inconsistente / Error* |
| **`access`** | Access | Access | *Inconsistente* | Access |

> **Regla de seguridad L2 y VTP:** Desactiva siempre DTP en todos los puertos de acceso y enlaces troncales mediante `switchport nonegotiate` para prevenir ataques de **VLAN Hopping (Switch Spoofing)**. Asimismo, mantén **VTP (*VLAN Trunking Protocol*)** en modo `transparent` u `off`: conectar accidentalmente un switch viejo con modo `Server` y mayor *Configuration Revision Number* puede sobrescribir y borrar todas las VLANs de producción en segundos.

### Ejemplo Real de Verificación `show interfaces trunk`
```text
Switch# show interfaces trunk
Port        Mode             Encapsulation  Status        Native vlan
Gi0/0       on               802.1q         trunking      99

Port        Vlans allowed on trunk
Gi0/0       10,20,99

Port        Vlans in spanning tree forwarding state and not pruned
Gi0/0       10,20,99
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

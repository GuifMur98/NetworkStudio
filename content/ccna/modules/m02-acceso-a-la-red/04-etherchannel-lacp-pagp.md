---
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

Si interconectas dos switches mediante dos o cuatro cables Ethernet para duplicar o cuadruplicar el ancho de banda troncal, Spanning Tree Protocol (STP) detectará inmediatamente un bucle de Capa 2 y colocará en estado de bloqueo todos los enlaces paralelos excepto uno. **EtherChannel** resuelve esa limitación combinando múltiples interfaces físicas Ethernet en un único **enlace lógico denominado Port-Channel**. Para STP, todo el haz se comporta como una sola interfaz de mayor ancho de banda agregado y menor costo; además, si falla un cable físico, el tráfico se redistribuye en milisegundos entre los enlaces restantes sin provocar recálculos de topología STP.

## Protocolos de negociación: LACP, PAgP y modo On

| Característica | LACP (Link Aggregation Control Protocol) | PAgP (Port Aggregation Protocol) | Modo estático (`On`) |
| :--- | :--- | :--- | :--- |
| **Estándar** | Abierto IEEE 802.3ad / 802.1AX | Propietario de Cisco | Sin protocolo de negociación |
| **Modos válidos** | `active` (inicia) / `passive` (espera) | `desirable` (inicia) / `auto` (espera) | `on` (forzado en ambos lados) |
| **Interoperabilidad** | Universal (Cisco, Linux, ESXi, Fortinet) | Exclusivo entre equipos Cisco | Universal (sin detección de fallos lógicos) |
| **Enlaces por grupo** | Hasta 16 (8 activos + 8 en espera *standby*) | Hasta 8 enlaces activos | Hasta 8 enlaces activos |

```text
Combinaciones que forman canal:
- LACP: active  <--> active   (SÍ)
- LACP: active  <--> passive  (SÍ)
- LACP: passive <--> passive  (NO - ninguno transmite LACPDU)
- PAgP: desirable <--> desirable (SÍ)
- PAgP: desirable <--> auto      (SÍ)
- PAgP: auto      <--> auto      (NO - ambos esperan)
- Modo estático: on <--> on      (SÍ, pero peligroso ante errores de cableado)
```

En redes empresariales se prefiere **LACP (`active` / `passive`)** porque valida constantemente mediante tramas LACPDU que ambos extremos pertenezcan al mismo switch lógico y cumplan los parámetros de puerto, evitando los bucles silenciosos que puede generar el modo `on` si un cable queda mal parcheado.

## Requisitos de compatibilidad y balanceo de carga

Para que Cisco IOS agrupe varios puertos físicos dentro de un mismo `Port-channel`, todas las interfaces miembro deben compartir exactamente la misma configuración:

1. **Velocidad y dúplex idénticos**: Todos los enlaces deben operar a la misma tasa (por ejemplo `1000 Mbps Full-Duplex`).
2. **Mismo modo de puerto**: Todos como `access` en la misma VLAN, o todos como `trunk`.
3. **Parámetros troncales idénticos**: Misma VLAN nativa y exactamente la misma lista en `switchport trunk allowed vlan`.
4. **Mismo costo STP y perfil de seguridad**: Sin discrepancias de PortFast o port-security.

Un detalle clave para el examen CCNA es que un flujo TCP individual no supera la velocidad de un único cable físico. EtherChannel **balancea la carga por flujo** aplicando un algoritmo *hash* (por defecto basado en MAC origen/destino o ajustable a IP origen/destino y puertos L4 con `port-channel load-balance src-dst-ip`), garantizando que los paquetes de una misma sesión nunca lleguen desordenados.

## Configuración paso a paso y verificación en IOS

La buena práctica consiste en limpiar primero los puertos físicos, asignar el `channel-group` y aplicar todos los parámetros de VLAN o trunk directamente sobre la interfaz lógica `Port-channel`, que los propaga automáticamente a sus miembros:

```text
! 1. Limpiar posibles parámetros previos en los puertos físicos
SW1(config)# default interface range GigabitEthernet0/1 - 2

! 2. Agrupar los puertos físicos con LACP en modo active
SW1(config)# interface range GigabitEthernet0/1 - 2
SW1(config-if-range)# channel-group 1 mode active
SW1(config-if-range)# no shutdown
SW1(config-if-range)# exit

! 3. Configurar el Port-Channel lógico como trunk 802.1Q
SW1(config)# interface Port-channel 1
SW1(config-if)# description Trunk LACP hacia SW2
SW1(config-if)# switchport trunk encapsulation dot1q
SW1(config-if)# switchport mode trunk
SW1(config-if)# switchport trunk native vlan 99
SW1(config-if)# switchport trunk allowed vlan 10,20,99
SW1(config-if)# no shutdown
```

Para comprobar el estado del haz y diagnosticar enlaces suspendidos:

```text
SW1# show etherchannel summary
Flags:  D - down        P - bundled in port-channel
        I - stand-alone s - suspended
        H - Hot-standby (LACP only)
        R - Layer3      S - Layer2
        U - in use      f - failed to allocate aggregator

Group  Port-channel  Protocol    Ports
------+-------------+-----------+-----------------------------------------------
1      Po1(SU)         LACP      Gi0/1(P)    Gi0/2(P)

SW1# show interfaces port-channel 1
SW1# show etherchannel load-balance
```

El indicador **`SU`** confirma un canal Capa 2 operativo (*Layer 2, in Use*) y la letra **`P`** junto a cada interfaz física garantiza que el puerto está agrupado y cursando tráfico. Si aparece **`I`** (stand-alone), el vecino no está enviando LACPDU; si aparece **`s`** (suspended) o **`D`** (down), existe un desajuste de parámetros entre miembros.

## Errores comunes

- **Configurar comandos de trunk en `Gi0/1` después de crear `Po1` en distinto orden**: Modificar un puerto físico de forma aislada rompe la homogeneidad con `Gi0/2` y suspende el miembro (`(s)` o `err-disabled`).
- **Dejar ambos extremos en `passive` (LACP) o `auto` (PAgP)**: Ambos switches esperan que el vecino inicie el protocolo y el canal nunca se forma.
- **Mezclar LACP con PAgP en el mismo enlace**: Configurar `mode active` en `SW1` y `mode desirable` en `SW2` es incompatible.
- **Cambiar `allowed vlan` solo en un extremo**: Provoca inconsistencia de VLANs y bloqueos parciales de tráfico dentro del Port-Channel.

## Checklist antes de avanzar

- [ ] Explico cómo EtherChannel evita el bloqueo de STP y redistribuye tráfico sin reconvergencia.
- [ ] Diferencio LACP (`active`/`passive`), PAgP (`desirable`/`auto`) y modo estático (`on`).
- [ ] Enumeró los requisitos obligatorios de compatibilidad entre puertos miembros.
- [ ] Configuro un `Port-channel` LACP aplicando los parámetros troncales sobre la interfaz lógica.
- [ ] Interpreto los flags `SU`, `P`, `I`, `s` y `D` en `show etherchannel summary`.

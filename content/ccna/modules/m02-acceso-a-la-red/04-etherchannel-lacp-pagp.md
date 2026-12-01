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

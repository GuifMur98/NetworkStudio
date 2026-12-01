---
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
                     /              \
          Gi0/1 (VLAN 10)         Gi0/2 (VLAN 20)
                   /                  \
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

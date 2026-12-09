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

Las VLANs segmentan el tráfico en la Capa 2, aislando los dominios de broadcast y evitando que los hosts de una VLAN se comuniquen directamente con los de otra. Para que los usuarios de la VLAN de Ventas accedan a servidores en la VLAN de Finanzas o salgan hacia Internet a través de un firewall, resulta obligatorio implementar **enrutamiento inter-VLAN en Capa 3**. En Cisco CCNA 200-301 v1.1 se evalúan dos arquitecturas principales —**Router-on-a-Stick (ROAS)** y **Switching Multicapa con SVIs**— además de los **Routed Ports** para enlaces punto a punto entre switches de Capa 3 y routers.

## Comparativa de arquitecturas inter-VLAN

| Criterio | Router-on-a-Stick (ROAS) | Switch Multicapa (SVIs) |
| :--- | :--- | :--- |
| **Hardware necesario** | Switch L2 + Router externo | Switch L3 (Catalyst multicapa) |
| **Interfaz gateway** | Subinterfaces (`Gi0/0.10`, `Gi0/0.20`) | Interfaces virtuales (`Vlan10`, `Vlan20`) |
| **Rendimiento** | Limitado por el enlace troncal único (hairpinning) | Conmutación y routing por hardware ASIC (*wire-speed*) |
| **Escalabilidad** | Ideal para sucursales pequeñas o laboratorios | Estándar en núcleos y distribución de campus |
| **Complejidad L2/L3** | Requiere tronco 802.1Q hacia el router | Solo requiere `ip routing` y VLAN activa |

## Arquitectura Router-on-a-Stick (ROAS)

En **ROAS**, una única interfaz física del router (por ejemplo `Gi0/0`) se conecta mediante un puerto troncal 802.1Q al switch L2. La interfaz física permanece sin dirección IP y se divide en **subinterfaces lógicas** asociadas cada una a un VLAN ID mediante `encapsulation dot1Q vlan-id`. Cuando un paquete viaja de VLAN 10 a VLAN 20, entra al router por el trunk etiquetado con ID 10, es enrutado en Capa 3 hacia la subinterfaz `.20` y regresa por el **mismo cable físico** etiquetado con ID 20 (fenómeno conocido como *hairpinning*, que comparte el ancho de banda en ambos sentidos).

```text
                  [      Router R1      ]
                         | Gi0/0 (Trunk 802.1Q: VLANs 10, 20)
                         | Gi0/0.10 = 192.168.10.1/24
                         | Gi0/0.20 = 192.168.20.1/24
                  [     Switch SW1      ]
                     /              \
          Gi0/1 (Access 10)      Gi0/2 (Access 20)
                   /                  \
           [ PC1 (Ventas) ]     [ PC2 (Finanzas) ]
```

```text
! En el Switch L2: puerto conectado al router en modo trunk
SW1(config)# vlan 10
SW1(config-vlan)# name VENTAS
SW1(config-vlan)# vlan 20
SW1(config-vlan)# name FINANZAS
SW1(config-vlan)# exit
SW1(config)# interface GigabitEthernet0/0
SW1(config-if)# switchport trunk encapsulation dot1q
SW1(config-if)# switchport mode trunk
SW1(config-if)# switchport trunk allowed vlan 10,20
SW1(config-if)# no shutdown

! En el Router R1: interfaz física encendida sin IP y subinterfaces 802.1Q
R1(config)# interface GigabitEthernet0/0
R1(config-if)# description Trunk hacia SW1
R1(config-if)# no ip address
R1(config-if)# no shutdown
R1(config-if)# exit

R1(config)# interface GigabitEthernet0/0.10
R1(config-subif)# description Gateway VLAN 10 (Ventas)
R1(config-subif)# encapsulation dot1Q 10
R1(config-subif)# ip address 192.168.10.1 255.255.255.0

R1(config)# interface GigabitEthernet0/0.20
R1(config-subif)# description Gateway VLAN 20 (Finanzas)
R1(config-subif)# encapsulation dot1Q 20
R1(config-subif)# ip address 192.168.20.1 255.255.255.0
```

Si la VLAN nativa en el switch fuera distinta de la 1 (por ejemplo, VLAN 99), se debe configurar `encapsulation dot1Q 99 native` en la subinterfaz correspondiente para mantener coherencia sin etiquetas.

## Enrutamiento multicapa con SVIs y Routed Ports

En redes de campus medianas y grandes, el enrutamiento inter-VLAN se ejecuta directamente en un **switch multicapa (Capa 3)** mediante **SVIs (Switch Virtual Interfaces)**. Cada SVI (`interface Vlan10`) actúa como puerta de enlace de su VLAN con procesamiento en ASIC a velocidad de cable, evitando el cuello de botella de un router externo.

Para que una SVI permanezca en estado `up/up` en Cisco IOS se deben cumplir tres condiciones: la VLAN debe existir en la base de datos (`vlan 10`), la SVI debe estar activa (`no shutdown`) y al menos un puerto de acceso o troncal que transporte esa VLAN debe encontrarse operativo (`up/up`).

```text
! Habilitar el motor de enrutamiento L3 en el Switch Multicapa
MLS(config)# ip routing

MLS(config)# vlan 10,20
MLS(config-vlan)# exit

MLS(config)# interface Vlan 10
MLS(config-if)# description Gateway SVI VLAN 10
MLS(config-if)# ip address 192.168.10.1 255.255.255.0
MLS(config-if)# no shutdown

MLS(config)# interface Vlan 20
MLS(config-if)# description Gateway SVI VLAN 20
MLS(config-if)# ip address 192.168.20.1 255.255.255.0
MLS(config-if)# no shutdown

! Puerto físico convertido a Routed Port L3 hacia router WAN o firewall
MLS(config)# interface GigabitEthernet0/0
MLS(config-if)# no switchport
MLS(config-if)# ip address 10.0.0.1 255.255.255.252
MLS(config-if)# no shutdown
```

A diferencia de una SVI, un **Routed Port** (`no switchport`) deshabilita por completo la conmutación de Capa 2, STP y DTP en esa interfaz física y la convierte en una interfaz dedicada de router apta para adyacencias OSPF o enlaces punto a punto `/30`.

Para verificar ambas arquitecturas utiliza `show ip interface brief`, `show ip route` (deben figurar las subredes de cada VLAN como `C` directamente conectadas) y `show interfaces trunk` en el lado L2.

## Errores comunes

- **Olvidar `no shutdown` en la interfaz física del router en ROAS**: Si `Gi0/0` permanece en `administratively down`, todas las subinterfaces `Gi0/0.X` quedan caídas automáticamente.
- **Invertir el orden de `encapsulation dot1Q` e `ip address`**: Cisco IOS exige asociar primero el tag VLAN en la subinterfaz antes de aceptar una dirección IP.
- **Omitir `ip routing` en el switch multicapa**: Sin este comando global, las SVIs responden a su propia IP de gestión, pero el switch no reenvía paquetes entre subredes distintas.
- **Ver una SVI en estado `up/down`**: Sucede cuando falta crear la VLAN en `vlan database` o ningún puerto activo (`up/up`) pertenece ni permite esa VLAN en un trunk.
- **Intentar asignar IP a un puerto L2 sin ejecutar `no switchport`**: IOS rechaza el comando `ip address` hasta que el puerto pasa a modo enrutado.

## Checklist antes de avanzar

- [ ] Comparo ventajas y limitaciones de rendimiento entre Router-on-a-Stick y SVIs en switch multicapa.
- [ ] Configuro subinterfaces `encapsulation dot1Q vlan` y puerto trunk correspondiente sin errores de orden.
- [ ] Habilito `ip routing` y verifico las condiciones `up/up` de cada `interface VlanX`.
- [ ] Convierto puertos físicos en enlaces de Capa 3 mediante `no switchport`.
- [ ] Verifico conectividad inter-VLAN con `show ip route`, `show ip interface brief` y `show interfaces trunk`.

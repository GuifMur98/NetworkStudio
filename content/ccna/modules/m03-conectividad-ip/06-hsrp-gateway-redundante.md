---
title: "HSRP: Protocolos de redundancia de primer salto (FHRP)"
order: 6
duration: 45
objectives:
  - "Comprender la necesidad de redundancia de puerta de enlace mediante First Hop Redundancy Protocols (FHRP)."
  - "Configurar HSRP (Hot Standby Router Protocol) en routers o switches multicapa Cisco con IP y MAC virtuales."
  - "Dominar los conceptos de Prioridad, Preemption e interfaz de seguimiento (Tracking) en HSRP."
examTopics: ["3.5"]
lab: "lab-14-hsrp-gateway-redundante"
quiz:
  - q: "¿Cuál es la función principal de HSRP (Hot Standby Router Protocol)?"
    options:
      - "Proporcionar una dirección IP y MAC virtual compartida entre dos o más routers para redundancia transparente del Gateway en los hosts."
      - "Balancear el tráfico de capa 2 entre diferentes switches troncales."
      - "Asignar direcciones IPv4 dinámicas a los clientes de la LAN."
      - "Acelerar la resolución de nombres DNS mediante almacenamiento en caché."
    answer: 0
    explain: "HSRP crea un router virtual con una IP y MAC virtual compartida; si el router activo falla, el router standby asume el control sin que los usuarios finales deban modificar su configuración de Default Gateway."
  - q: "¿Qué comando es indispensable para que un router con mayor prioridad recupere el rol de Router Activo una vez que regresa de una falla?"
    options:
      - "standby <group> preempt"
      - "standby <group> priority 150"
      - "standby <group> recover"
      - "standby <group> failover"
    answer: 0
    explain: "Por defecto, HSRP no es apropiativo (non-preemptive). El comando 'standby <group> preempt' es obligatorio para que el router reclame el rol de Activo cuando vuelve a estar operativo."
  - q: "¿Cuál es el formato de la dirección MAC virtual utilizada por HSRP versión 1?"
    options:
      - "0000.0c07.acXX (donde XX es el número de grupo HSRP en hexadecimal)"
      - "0000.5e00.01XX"
      - "0007.b400.01XX"
      - "0000.0c9f.fXXX"
    answer: 0
    explain: "En HSRPv1 la MAC virtual es 0000.0c07.acXX. En HSRPv2 es 0000.0c9f.fXXX, y en VRRP es 0000.5e00.01XX."
  - q: "¿Qué mecanismo de HSRP permite decrementar la prioridad del router activo si cae su enlace WAN ascendente hacia el proveedor de servicios?"
    options:
      - "Interface Tracking (standby track)"
      - "BPDU Guard"
      - "Dynamic ARP Inspection"
      - "Proxy ARP Reduction"
    answer: 0
    explain: "El seguimiento de interfaz (standby track) monitorea una interfaz externa; si esta cae, decrementa la prioridad de HSRP para permitir que el router standby asuma el rol activo."
---

## Para qué sirve este tema

En las computadoras y servidores de una red corporativa, el **Default Gateway (Puerta de Enlace)** se configura de forma estática o mediante DHCP con una única dirección IP. Si el router físico que posee esa IP se apaga, pierde energía o sufre un fallo de hardware, **todos los dispositivos de la subred quedan incomunicados con el exterior**, convirtiendo al gateway en un único punto de falla (*Single Point of Failure - SPOF*).

Los protocolos **FHRP (First Hop Redundancy Protocols)** resuelven este problema agrupando dos o más routers físicos para presentar **un único router virtual** ante los clientes de la LAN.

```text
                  [ Router 1 (Activo) ] ====== Enlace WAN ====== Internet
                 /  IP Física: 192.168.1.2
[ Hosts / PCs ] /
  Gateway: 192.168.1.1 (IP Virtual Compartida)
                                 \  IP Física: 192.168.1.3
                  [ Router 2 (Standby) ] ===== Enlace WAN ====== Internet
```

## Comparativa de Protocolos FHRP

| Protocolo | Propietario / Estándar | Roles de Routers | MAC Virtual | Multicast |
|---|---|---|---|---|
| **HSRPv1** | Propietario Cisco | Activo, Standby, Listen | `0000.0c07.acXX` | `224.0.0.2` (UDP 1985) |
| **HSRPv2** | Propietario Cisco (Soporta IPv6 y 4095 grupos) | Activo, Standby, Listen | `0000.0c9f.fXXX` | `224.0.0.102` |
| **VRRPv2/v3** | Estándar IEEE (RFC 5798) | Master, Backup | `0000.5e00.01XX` | `224.0.0.18` (IP proto 112) |
| **GLBP** | Propietario Cisco (Balanceo de carga activo) | AVG (Active Virtual Gateway), AVF | Varias MACs dinámicas | `224.0.0.102` |

## Conceptos Clave de HSRP

1. **Router Activo**: El router que atiende y reenvía activamente el tráfico enviado a la IP y MAC virtual. Responde a las peticiones ARP de los hosts.
2. **Router Standby**: Monitorea al router activo mediante mensajes *Hello* periódicos (por defecto cada 3 segundos). Si deja de recibir Hellos durante el tiempo *Hold* (por defecto 10 segundos), asume inmediatamente el rol activo.
3. **Prioridad**: Determina qué router será el activo. El valor por defecto es **100** (rango 1–255). El router con mayor prioridad gana. En caso de empate, gana la IP física más alta configurada en la interfaz HSRP.
4. **Preemption (`preempt`)**: Por defecto, un router con mayor prioridad **no derroca** a un router activo ya establecido. Habilitar `preempt` permite que el router preferido retome su rol de Activo tan pronto como se recupere.

## Configuración de HSRP en Cisco IOS

### Router 1 (Router Primario Preferido):
```cisco
Router1(config)# interface GigabitEthernet0/0/1
Router1(config-if)# ip address 192.168.1.2 255.255.255.0
Router1(config-if)# standby version 2
Router1(config-if)# standby 1 ip 192.168.1.1
Router1(config-if)# standby 1 priority 110
Router1(config-if)# standby 1 preempt
Router1(config-if)# standby 1 track GigabitEthernet0/0/0 20
```

### Router 2 (Router Secundario / Respaldo):
```cisco
Router2(config)# interface GigabitEthernet0/0/1
Router2(config-if)# ip address 192.168.1.3 255.255.255.0
Router2(config-if)# standby version 2
Router2(config-if)# standby 1 ip 192.168.1.1
Router2(config-if)# standby 1 priority 100
Router2(config-if)# standby 1 preempt
```

### Cómo funciona el Object Tracking:
En Router 1, la prioridad inicial es **110**. Si su interfaz WAN `GigabitEthernet0/0/0` cae, el comando `standby 1 track GigabitEthernet0/0/0 20` resta 20 puntos a su prioridad, reduciéndola a **90**. Como Router 2 tiene prioridad **100** y cuenta con `preempt`, Router 2 pasa a ser el Router Activo de forma inmediata, evitando un "agujero negro" de tráfico.

## Verificación de HSRP

```cisco
Router1# show standby brief
                     P indicates configured to preempt.
                     |
Interface   Grp  Pri P State   Active          Standby         Virtual IP
Gi0/0/1     1    110 P Active  local           192.168.1.3     192.168.1.1

Router1# show standby
GigabitEthernet0/0/1 - Group 1 (version 2)
  State is Active
    5 state changes, last state change 00:04:12
  Virtual IP address is 192.168.1.1
  Active router is local
  Standby router is 192.168.1.3, priority 100 (expires in 8.128 sec)
  Priority 110 (configured 110)
    Track interface GigabitEthernet0/0/0 state Up decrement 20
  Preemption enabled
```

## Temporizadores HSRP, Autenticación MD5 y Equivalencia con VRRP / GLBP

Por defecto, HSRP envía Hellos cada **3 segundos** con un *Hold Time* de **10 segundos**. En redes sensibles a voz o transacciones en tiempo real, es posible reducir estos temporizadores a milisegundos (sin saturar la CPU en interfaces con muchas subinterfaces) y autenticar el grupo para impedir que un router malicioso secuestre la IP virtual:

```cisco
! Tuning agresivo de temporizadores y autenticación MD5 en HSRPv2
Router1(config-if)# standby 1 timers msec 250 msec 750
Router1(config-if)# standby 1 authentication md5 key-string ClaveHSRP2026!
```

### Arquitectura de VRRP (Estándar IETF) y GLBP (Balanceo Activo-Activo)
- **VRRP (RFC 5798):** Al ser estándar abierto, permite redundancia de primer salto entre un router Cisco y un firewall FortiGate/Linux (`keepalived`). El router principal se denomina **Master** (por defecto el dueño de la IP real si coincide con la VIP recibe prioridad 255) y los demás **Backup**; a diferencia de HSRP, **VRRP tiene `preempt` habilitado por defecto** y envía anuncios cada **1 segundo** solo desde el Master hacia `224.0.0.18`.
- **GLBP (*Gateway Load Balancing Protocol*):** A diferencia de HSRP/VRRP donde el router Standby permanece ocioso en reenvío, GLBP elige un **AVG (*Active Virtual Gateway*)** que asigna hasta 4 direcciones MAC virtuales distintas a distintos **AVFs (*Active Virtual Forwarders*)** respondiendo en *round-robin*, *weighted* o *host-dependent* a las peticiones ARP para aprovechar simultáneamente ambos uplinks WAN.

```cisco
! Equivalente rápido de VRRP en Cisco IOS
Router1(config-if)# vrrp 10 ip 192.168.10.1
Router1(config-if)# vrrp 10 priority 120
```

## Errores comunes

- **Versiones discordantes (HSRPv1 vs HSRPv2)**: HSRPv1 y HSRPv2 usan formatos de paquete y direcciones multicast incompatibles (`224.0.0.2` vs `224.0.0.102`). Si un router está en v1 y el otro en v2, ambos creerán que están solos y ambos se proclamarán **Activos** al mismo tiempo, provocando colisiones de IP virtual.
- **Olvidar el comando `preempt`**: Si el router primario se reinicia, cuando vuelva a encender se quedará en estado Standby aunque tenga prioridad 150, a menos que tenga configurado `standby <grp> preempt`.

## Checklist antes de avanzar

- [ ] Comprendo la necesidad de redundancia de primer salto y cómo la IP virtual protege a los hosts.
- [ ] Conozco las direcciones MAC virtuales de HSRPv1 (`0000.0c07.acXX`) y HSRPv2 (`0000.0c9f.fXXX`).
- [ ] Sé cómo configurar prioridad, preemption y tracking de interfaz.
- [ ] Sé interpretar la salida del comando `show standby brief`.

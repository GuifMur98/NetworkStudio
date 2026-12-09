---
title: "Rutas estáticas, ruta por defecto y rutas flotantes"
order: 2
duration: 45
objectives:
  - "Configurar rutas estáticas estándar, rutas estáticas recursivas, completamente especificadas y directas."
  - "Implementar la ruta por defecto IPv4 (0.0.0.0/0) e IPv6 (::/0) para salida a Internet o enlace ascendente."
  - "Diseñar rutas estáticas flotantes modificando la distancia administrativa para redundancia automática."
examTopics: ["3.1", "3.2", "3.3"]
lab: "lab-09-rutas-estaticas"
quiz:
  - q: "¿Cuál es la sintaxis correcta en Cisco IOS para configurar una ruta por defecto hacia la IP 203.0.113.1?"
    options:
      - "ip route 0.0.0.0 0.0.0.0 203.0.113.1"
      - "ip default-gateway 203.0.113.1"
      - "route default 0.0.0.0/0 203.0.113.1"
      - "ip route any any 203.0.113.1"
    answer: 0
    explain: "En Cisco IOS, la ruta por defecto se define con 'ip route 0.0.0.0 0.0.0.0 <next-hop|interfaz>'."
  - q: "¿Qué es una ruta estática flotante (Floating Static Route)?"
    options:
      - "Una ruta estática configurada con una distancia administrativa superior a la de la ruta principal para actuar como respaldo."
      - "Una ruta que cambia aleatoriamente su dirección IP de siguiente salto."
      - "Una ruta que solo funciona cuando se utiliza Wi-Fi."
      - "Una ruta que redistribuye tráfico multicast en interfaces virtuales."
    answer: 0
    explain: "Una ruta estática flotante tiene una AD mayor (por ejemplo, 120 o 200) que el protocolo primario (por ejemplo, OSPF con AD 110). Permanece inactiva en la tabla hasta que la ruta primaria falla."
  - q: "¿Qué problema puede ocurrir si se configura una ruta estática apuntando únicamente a una interfaz de salida Ethernet (Broadcast Multiaccess) sin indicar la IP del siguiente salto?"
    options:
      - "El router genera tormentas de peticiones ARP por cada IP de destino, agotando la memoria de la tabla ARP del equipo (Proxy ARP)."
      - "El router deshabilita automáticamente la interfaz Ethernet por seguridad."
      - "El protocolo STP bloquea el puerto de forma indefinida."
      - "No hay ningún problema, es la configuración recomendada por Cisco."
    answer: 0
    explain: "En interfaces multiacceso Ethernet, apuntar solo a la interfaz obliga al router a enviar una petición ARP para cada dirección IP destino individual que transite por esa ruta, confiando en Proxy ARP del vecino y saturando la tabla ARP."
  - q: "¿Cuál es el comando equivalente a 'ip route 0.0.0.0 0.0.0.0 2001:db8:1::1' en IPv6?"
    options:
      - "ipv6 route ::/0 2001:db8:1::1"
      - "ipv6 default-route 2001:db8:1::1"
      - "ip route6 any 2001:db8:1::1"
      - "ipv6 route 0.0.0.0/0 2001:db8:1::1"
    answer: 0
    explain: "La ruta por defecto en IPv6 se especifica con la notación de prefijo ::/0 mediante 'ipv6 route ::/0 <next-hop>'."
---

## Para qué sirve este tema

Las **rutas estáticas** son entradas introducidas manualmente por el administrador en la tabla de enrutamiento. A diferencia de los protocolos de enrutamiento dinámico, las rutas estáticas no consumen ancho de banda en la red ni ciclos de CPU en el router calculando algoritmos. Se utilizan ampliamente en redes pequeñas, en conexiones de enlace stub hacia proveedores de Internet (ISP) mediante la **ruta por defecto**, y como mecanismos de respaldo ante caídas de enlaces primarios con **rutas flotantes**.

## Tipos de Rutas Estáticas en Cisco IOS

En Cisco IOS existen distintas formas de declarar una ruta estática según cómo deba resolverse el siguiente salto en la tabla de reenvío (**FIB - Forwarding Information Base**). Elegir la variante adecuada evita sobrecarga de CPU o tormentas ARP en redes Ethernet.

| Tipo de ruta estática | Sintaxis de ejemplo | Uso recomendado | Comportamiento L2/L3 |
| :--- | :--- | :--- | :--- |
| **Recursiva** | `ip route 192.168.20.0 255.255.255.0 10.1.1.2` | Topologías con múltiples saltos o next-hop alcanzable por IGP | Requiere doble búsqueda (ruta + interfaz de salida hacia el next-hop) |
| **Directamente conectada** | `ip route 192.168.20.0 255.255.255.0 Serial0/1/0` | Exclusivamente enlaces **punto a punto** (Serial, HDLC, PPP, túnel GRE) | En Ethernet obliga al router a enviar ARP por cada IP destino (Proxy ARP) |
| **Completamente especificada** | `ip route 192.168.20.0 255.255.255.0 Gi0/0/0 10.1.1.2` | Enlaces **Ethernet / Multiacceso** compartidos | Elimina la búsqueda recursiva y resuelve ARP únicamente hacia `10.1.1.2` |
| **Por defecto (Quad-Zero)** | `ip route 0.0.0.0 0.0.0.0 203.0.113.1` | Routers stub hacia un proveedor ISP o núcleo corporativo | Coincide con cualquier destino sin entrada más específica (LPM) |
| **Flotante (Floating Static)** | `ip route 10.0.0.0 255.0.0.0 198.51.100.2 150` | Enlaces secundarios de respaldo ante caída de ruta primaria | Permanece oculta en la RIB mientras exista una ruta con menor AD |

```cisco
! 1. Ruta Estática Recursiva (especifica la IP del siguiente salto)
Router(config)# ip route 192.168.20.0 255.255.255.0 10.1.1.2

! 2. Ruta Directamente Conectada (especifica solo la interfaz de salida)
! Usar solo en enlaces punto a punto (Serial o GRE), nunca en Ethernet
Router(config)# ip route 192.168.20.0 255.255.255.0 Serial0/1/0

! 3. Ruta Completamente Especificada (interfaz local + IP de siguiente salto)
! Recomendada en enlaces Ethernet compartidos
Router(config)# ip route 192.168.20.0 255.255.255.0 GigabitEthernet0/0/0 10.1.1.2
```

### Explicación de la recursión y CEF:
En la opción 1 (recursiva), el router debe hacer una primera consulta para encontrar la ruta hacia `192.168.20.0/24`, la cual le indica el siguiente salto `10.1.1.2`. Luego realiza una segunda consulta para determinar por qué interfaz física local alcanza a `10.1.1.2`. Con **Cisco Express Forwarding (CEF)** habilitado, esta doble consulta se precalcula una sola vez al programar la tabla FIB en hardware o memoria rápida, evitando penalizar paquete por paquete. Además, si la interfaz local hacia `10.1.1.2` cae, la ruta recursiva se retira automáticamente de la tabla de enrutamiento porque su siguiente salto deja de ser alcanzable.

## Rutas Estáticas en IPv6 y Ruta por Defecto

La **ruta por defecto** (`0.0.0.0/0` en IPv4 y `::/0` en IPv6) actúa como **Gateway of Last Resort**: coincide con cualquier dirección de destino cuando no existe un prefijo más específico en la tabla de enrutamiento por regla de **Longest Prefix Match (LPM)**.

En IPv6 existen una particularidad crítica respecto a las direcciones **Link-Local (`fe80::/10`)**: como el mismo prefijo `fe80::/10` existe simultáneamente en todas las interfaces del router, una ruta estática IPv6 que apunte a la dirección Link-Local del vecino **debe ser obligatoriamente completamente especificada** (indicando tanto la interfaz local de salida como la dirección Link-Local del siguiente salto).

```cisco
! IPv4: Ruta por defecto 0.0.0.0 con máscara 0.0.0.0
Router(config)# ip route 0.0.0.0 0.0.0.0 203.0.113.1

! IPv6: Habilitar enrutamiento unicast y definir ruta por defecto ::/0
Router(config)# ipv6 unicast-routing
Router(config)# ipv6 route ::/0 2001:db8:acad:1::1

! IPv6: Ruta completamente especificada usando Link-Local como next-hop
Router(config)# ipv6 route 2001:db8:acad:20::/64 GigabitEthernet0/0/0 fe80::2
```

Verificación en la tabla IPv4 e IPv6:
```text
Router# show ip route static
Gateway of last resort is 203.0.113.1 to network 0.0.0.0
S*    0.0.0.0/0 [1/0] via 203.0.113.1
S     192.168.20.0/24 [1/0] via 10.1.1.2, GigabitEthernet0/0/0

Router# show ipv6 route static
S   ::/0 [1/0]
     via 2001:DB8:ACAD:1::1
S   2001:DB8:ACAD:20::/64 [1/0]
     via FE80::2, GigabitEthernet0/0/0
```
El asterisco (`*`) junto a la `S` indica que la ruta es candidata a ser el Gateway de Último Recurso, y el bloque `[1/0]` muestra la **Distancia Administrativa (1)** y la **métrica (0)**.

## Rutas Estáticas Flotantes (Floating Static Routes)

Una ruta flotante es una ruta estática configurada con una **Distancia Administrativa personalizada mayor** que la del protocolo principal que opera en el enlace primario. Mientras el enlace primario esté operativo, la ruta estática permanece invisible en la RIB. Si el enlace principal cae, el router instala automáticamente la ruta flotante.

```text
               +---- Enlace Primario (Fibra 1 Gbps / OSPF AD 110) ----+
[ Router Sede ]                                                        [ Router Central ]
               +---- Enlace Secundario (4G/LTE / Estática Flotante AD 150) +
```

### Configuración de la Ruta Flotante:
```cisco
! Ruta primaria aprendida por OSPF (AD = 110)
! Configuramos la ruta de respaldo estática con AD = 150
Router(config)# ip route 10.0.0.0 255.0.0.0 198.51.100.2 150
```

Si el proceso OSPF pierde la adyacencia o cae la interfaz de fibra, la ruta de 10.0.0.0/8 desaparece de la tabla OSPF, y en ese milisegundo el router promueve la ruta estática con AD 150 a la tabla de enrutamiento activa.

## Verificación de Rutas Estáticas

```cisco
Router# show ip route static
Router# show ip route 0.0.0.0
Router# ping 192.168.20.1 source GigabitEthernet0/0/1
```

## Errores comunes

- **Apuntar una ruta a una interfaz Ethernet sin IP de siguiente salto**: Como GigabitEthernet es un medio multiacceso de difusión, el router asume que todos los hosts de la subred destino están conectados físicamente a ese cable y envía paquetes de sondeo ARP masivos (Proxy ARP), lo que degrada el rendimiento.
- **Olvidar habilitar 'ipv6 unicast-routing'**: En routers Cisco, el enrutamiento IPv6 está deshabilitado por defecto. Si no se ejecuta este comando global, los comandos `ipv6 route` no surten efecto y el equipo actúa como un host final IPv6.

## Checklist antes de avanzar

- [ ] Sé cómo configurar una ruta estática recursiva y una completamente especificada.
- [ ] Entiendo el funcionamiento de la ruta por defecto `0.0.0.0 0.0.0.0` y `::/0`.
- [ ] Puedo diseñar y probar una ruta estática flotante con AD superior a OSPF o EIGRP.
- [ ] Sé interpretar la bandera `S*` en la tabla de enrutamiento.

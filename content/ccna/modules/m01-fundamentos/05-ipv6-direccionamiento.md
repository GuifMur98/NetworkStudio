---
title: "IPv6: direccionamiento, tipos y autoconfiguración"
order: 5
duration: 45
objectives:
  - "Escribir y comprimir direcciones IPv6 correctamente."
  - "Identificar GUA, ULA, link-local, multicast y anycast."
  - "Explicar SLAAC, Neighbor Discovery y EUI-64, y configurar IPv6 en IOS."
examTopics: ["1.8", "1.9"]
lab: "lab-03-ipv6-y-rutas-estaticas"
quiz:
  - q: "¿Cómo se comprime correctamente 2001:0db8:0000:0000:0000:ff00:0042:8329?"
    options:
      - "2001:db8::ff00:42:8329"
      - "2001:db8:0:0:ff00:42:8329"
      - "2001:db8::ff00:0042:8329::"
      - "2001:db8:0::ff00::42:8329"
    answer: 0
    explain: "Se eliminan ceros a la izquierda y se sustituye una sola secuencia de grupos cero por ::."
  - q: "¿Qué prefijo identifica las direcciones link-local?"
    options:
      - "2000::/3"
      - "fc00::/7"
      - "fe80::/10"
      - "ff00::/8"
    answer: 2
    explain: "Las link-local usan fe80::/10, no son enrutables y se generan en cada interfaz."
  - q: "¿Qué mensaje IPv6 usa un router para anunciar el prefijo a los hosts?"
    options:
      - "Router Solicitation (RS)"
      - "Router Advertisement (RA)"
      - "Neighbor Solicitation (NS)"
      - "Neighbor Advertisement (NA)"
    answer: 1
    explain: "El RA lleva el prefijo y flags (A, O, M); el host puede formar su dirección por SLAAC."
  - q: "¿Cuál es la longitud estándar de un prefijo de subred IPv6 para LAN?"
    options:
      - "/48"
      - "/56"
      - "/64"
      - "/128"
    answer: 2
    explain: "El estándar para LAN es /64: deja 64 bits de interface ID y habilita SLAAC."
---

## Para qué sirve este tema

El agotamiento de IPv4 hace que las redes empresariales, los proveedores de servicio y los campus universitarios migren de forma progresiva a **IPv6**. Más allá de ampliar el espacio de direcciones a 128 bits, IPv6 simplifica la cabecera IP para acelerar el reenvío en routers, elimina la dependencia de NAT para conectividad extremo a extremo, sustituye el broadcast por multicast dirigido y habilita autoconfiguración sin estado (**SLAAC**). En el examen CCNA 200-301 v1.1 debes dominar tanto la representación hexadecimal y compresión de prefijos como la lógica de **Neighbor Discovery**, **EUI-64** y la configuración básica en Cisco IOS.

## Representación de 128 bits, compresión y tipos de dirección

IPv6 utiliza **128 bits** agrupados en ocho hextetos hexadecimales de 16 bits separados por dos puntos. Para abreviar direcciones existen dos reglas estrictas (RFC 5952):

1. **Omitir ceros a la izquierda** en cada hexteto: `0db8` pasa a `db8` y `0042` a `42`. Los ceros a la derecha nunca se eliminan (`ff00` no equivale a `ff`).
2. **Reemplazar una única secuencia contigua de hextetos en cero** por `::`. Usar `::` más de una vez resulta ambiguo e inválido.

```text
Expandida:   2001:0db8:0000:0000:0000:ff00:0042:8329
Comprimida:  2001:db8::ff00:42:8329
```

En un bloque empresarial `/48` como `2001:db8:acad::/48`, los primeros 48 bits son el **prefijo global**, los siguientes 16 forman el **Subnet ID** (65 536 subredes `/64`, por ejemplo `2001:db8:acad:10::/64` para VLAN 10 o `2001:db8:acad:20::/64` para VLAN 20) y los últimos 64 bits constituyen el **Interface ID**.

| Tipo de dirección | Prefijo | Alcance y función operativa |
| :--- | :--- | :--- |
| Global Unicast (GUA) | `2000::/3` | Dirección pública enrutable en Internet |
| Unique Local (ULA) | `fc00::/7` | Direccionamiento privado interno, no enrutable en Internet |
| Link-Local | `fe80::/10` | Obligatoria por interfaz; válida solo en el enlace local |
| Multicast | `ff00::/8` | Entrega uno-a-muchos; reemplaza por completo al broadcast |
| Loopback | `::1/128` | Interfaz interna del host (equivalente a `127.0.0.1`) |
| Unspecified | `::/128` | Ausencia de dirección durante arranque DHCPv6/DAD |
| Anycast | GUA / ULA | Misma dirección en varios nodos; entrega al más cercano |

IPv6 carece de broadcast y emplea direcciones multicast de enlace (`ff02::1` todos los nodos, `ff02::2` todos los routers, `ff02::1:ff00:0/104` *Solicited-Node Multicast* para Neighbor Discovery y `ff02::5`/`6` para OSPFv3).

## Autoconfiguración SLAAC, EUI-64 y Neighbor Discovery

**EUI-64** construye un Interface ID de 64 bits a partir de la dirección MAC de 48 bits: divide la MAC en dos mitades de 24 bits, inserta `FFFE` en el centro e invierte el séptimo bit (bit U/L, Universal/Local) del primer byte. Por ejemplo, la MAC `00:1A:2B:3C:4D:5E` transforma el primer byte `00` (`00000000`) en `02` (`00000010`), generando `021a:2bff:fe3c:4d5e`.

**SLAAC (Stateless Address Autoconfiguration)** permite que un host obtenga conectividad sin servidor DHCP centralizado mediante mensajes ICMPv6 de **Neighbor Discovery (NDP)**:

1. La interfaz genera primero su dirección **link-local** (`fe80::/64`) usando EUI-64 o un identificador aleatorio por privacidad (RFC 4941).
2. Ejecuta **DAD (Duplicate Address Detection)** enviando un **Neighbor Solicitation (NS)** hacia la dirección Solicited-Node Multicast de su propia IP tentativa; si nadie responde con **Neighbor Advertisement (NA)**, la dirección es única.
3. El host envía un **Router Solicitation (RS)** a `ff02::2`.
4. El router responde con un **Router Advertisement (RA)** hacia `ff02::1` anunciando el prefijo de red, la duración y tres flags clave: **A** (autoconfiguración SLAAC), **O** (Other Config: pedir DNS vía DHCPv6 stateless) y **M** (Managed: usar DHCPv6 stateful para dirección y DNS).

Además de sustituir a ARP mediante pares NS/NA para resolver direcciones MAC, NDP gestiona el descubrimiento de routers y notificaciones de redirección.

## Configuración y verificación en Cisco IOS

```text
R1(config)# ipv6 unicast-routing
R1(config)# interface GigabitEthernet0/0
R1(config-if)# ipv6 address 2001:db8:acad:10::1/64
R1(config-if)# ipv6 address fe80::1 link-local
R1(config-if)# no shutdown
R1(config-if)# exit
R1(config)# ipv6 route ::/0 2001:db8:acad:10::254
```

El comando global `ipv6 unicast-routing` es indispensable: sin él, el router no reenvía paquetes IPv6 entre interfaces ni transmite mensajes RA hacia los hosts de la LAN. Asimismo, definir manualmente `fe80::1` como link-local facilita identificar el *default gateway* en capturas y tablas de rutas.

```text
R1# show ipv6 interface brief
GigabitEthernet0/0        [up/up]
    FE80::1
    2001:DB8:ACAD:10::1
R1# show ipv6 route
IPv6 Routing Table - default - 4 entries
C   2001:DB8:ACAD:10::/64 [0/0]
     via GigabitEthernet0/0, directly connected
L   2001:DB8:ACAD:10::1/128 [0/0]
     via GigabitEthernet0/0, receive
S   ::/0 [1/0]
     via 2001:DB8:ACAD:10::254
R1# show ipv6 neighbors
IPv6 Address                Age  Link-layer Address  State  Interface
2001:DB8:ACAD:10::254       0    0050.56aa.0002      REACH  Gi0/0
```

## Errores comunes

- **Usar `::` dos veces en una misma dirección**: Provoca una dirección ambigua rechazada por cualquier parser IOS o sistema operativo.
- **Olvidar `ipv6 unicast-routing`**: Sin este comando global, el router acepta la IP en la interfaz pero no envía anuncios RA ni enruta tráfico IPv6.
- **Confundir `fe80::/10` con `::1`**: `::1` es la interfaz loopback interna del equipo, mientras que `fe80::` identifica la dirección link-local en cada enlace físico o SVI.
- **Suponer que IPv6 usa ARP o broadcast**: IPv6 depende completamente de multicast e ICMPv6 NDP (`NS`/`NA`); filtrar ICMPv6 en una ACL rompe la resolución de Capa 2.
- **Cambiar el prefijo LAN de `/64` a `/80` o `/96`**: Aunque funciona con direcciones estáticas, rompe SLAAC porque el estándar exige 64 bits exactos de Interface ID.

## Checklist antes de avanzar

- [ ] Comprimo y expando direcciones IPv6 aplicando la regla única de `::` y eliminación de ceros iniciales.
- [ ] Distingo GUA (`2000::/3`), ULA (`fc00::/7`), link-local (`fe80::/10`), multicast (`ff00::/8`) y anycast.
- [ ] Explico el cálculo EUI-64 y el flujo completo SLAAC (DAD, RS/RA y flags A, O, M).
- [ ] Configuro direcciones GUA, link-local manuales y rutas por defecto `::/0` en Cisco IOS.
- [ ] Verifico vecinos e interfaces con `show ipv6 neighbors`, `show ipv6 route` y `show ipv6 interface brief`.

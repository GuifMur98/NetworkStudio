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

## Un espacio de 128 bits

IPv6 usa **128 bits** agrupados en ocho bloques de 16 bits escritos en hexadecimal, separados por
dos puntos. Una dirección completa se ve así:

```text
2001:0db8:0000:0000:0000:ff00:0042:8329
```

Reglas de compresión:

1. Se eliminan los ceros a la izquierda de cada bloque: `0db8` → `db8`, `0042` → `42`.
2. Una sola secuencia de bloques completamente cero se reemplaza por `::`.
3. `::` solo puede aparecer una vez.

```text
2001:db8::ff00:42:8329
```

El prefijo se escribe con `/`: `2001:db8:acad:1::/64`. Los primeros 48 bits suelen ser el prefijo
global del proveedor, los siguientes 16 el **subnet ID** y los últimos 64 el **interface ID**.

## Tipos de dirección

| Tipo | Prefijo | Función |
|---|---|---|
| Global unicast (GUA) | 2000::/3 | Enrutable en Internet |
| Unique local (ULA) | fc00::/7 | Privada, no enrutable |
| Link-local | fe80::/10 | Solo en el enlace; obligatoria |
| Multicast | ff00::/8 | Entrega a un grupo |
| Loopback | ::1/128 | El propio host |
| Unspecified | ::/128 | Sin dirección asignada |
| Anycast | GUA | El más cercano de un grupo |

Multicast importantes:

- `ff02::1` — todos los nodos del enlace.
- `ff02::2` — todos los routers del enlace.
- `ff02::1:ff00:0/104` — solicited-node multicast, usada por Neighbor Discovery.
- `ff02::5` y `ff02::6` — OSPFv3 AllSPFRouters y AllDRouters.

No existe broadcast en IPv6: su función la cubre el multicast.

## Cómo se forma una dirección

**EUI-64**: el host toma su MAC de 48 bits, inserta `FFFE` en el medio e invierte el bit U/L del
primer octeto. Ejemplo: MAC `00:1A:2B:3C:4D:5E` → interface ID `021a:2bff:fe3c:4d5e`.

**SLAAC** (Stateless Address Autoconfiguration):

1. El host genera una link-local (EUI-64 o aleatoria) y hace **DAD** (Duplicate Address Detection)
   con Neighbor Solicitation.
2. Envía un **Router Solicitation (RS)** a `ff02::2`.
3. El router responde con **Router Advertisement (RA)** a `ff02::1`, con prefijo y flags.
4. Si el flag A está activo, el host combina prefijo + interface ID y obtiene su GUA.
5. Si el flag M está activo, usa DHCPv6 stateful; si solo O, DHCPv6 stateless para DNS.

**Neighbor Discovery (ND)** reemplaza a ARP: NS/NA resuelven la MAC de un vecino, RS/RA descubren
routers y prefijos, y los redirects informan una mejor ruta.

## Configuración en Cisco IOS

```text
R1(config)# ipv6 unicast-routing
R1(config)# interface GigabitEthernet0/0
R1(config-if)# ipv6 address 2001:db8:acad:1::1/64
R1(config-if)# ipv6 address fe80::1 link-local
R1(config-if)# no shutdown
R1(config-if)# exit
R1(config)# ipv6 route ::/0 2001:db8:acad:1::2
```

- `ipv6 unicast-routing` es obligatorio para que el router envíe RA y enrute IPv6.
- Sin `ipv6 address`, la interfaz igual genera una link-local automáticamente.
- La ruta por defecto es `::/0`.

Verificación:

```text
R1# show ipv6 interface brief
GigabitEthernet0/0        [up/up]
    FE80::1
    2001:DB8:ACAD:1::1
R1# show ipv6 route
IPv6 Routing Table - default - 4 entries
C   2001:DB8:ACAD:1::/64 [0/0]
     via GigabitEthernet0/0, directly connected
L   2001:DB8:ACAD:1::1/128 [0/0]
     via GigabitEthernet0/0, receive
S   ::/0 [1/0]
     via 2001:DB8:ACAD:1::2
R1# show ipv6 neighbors
IPv6 Address                Age  Link-layer Address  State  Interface
2001:DB8:ACAD:1::2          0    0050.56aa.0002      REACH  Gi0/0
```

## Subnetting IPv6

El subnet ID está entre el prefijo y el interface ID. Con un /48 asignado puedes crear 65 536 /64.
Ejemplo: `2001:db8:acad::/48`:

| Subred | Prefijo |
|---|---|
| VLAN 10 | 2001:db8:acad:10::/64 |
| VLAN 20 | 2001:db8:acad:20::/64 |
| VLAN 30 | 2001:db8:acad:30::/64 |

La notación hexadecimal hace que los IDs 10, 20 y 30 sean legibles; no son decimales.

## Errores comunes

- Usar `::` dos veces en la misma dirección.
- Asignar un /64 a un enlace punto a punto cuando un /127 es válido y más limpio.
- Olvidar `ipv6 unicast-routing` y preguntarse por qué los hosts no reciben RA.
- Confundir link-local con loopback: `fe80::/10` es por interfaz; `::1` es el propio host.
- Creer que IPv6 tiene broadcast: no lo tiene, usa multicast.

## Checklist antes de avanzar

- [ ] Comprimo y expandо direcciones IPv6 sin errores.
- [ ] Distingo GUA, ULA, link-local, multicast y anycast.
- [ ] Explico SLAAC, RS/RA, NS/NA y DAD.
- [ ] Configuro direcciones y rutas IPv6 en IOS.
- [ ] Sé por qué una LAN usa /64.

---
title: "Routing, reenvío y tabla de rutas"
order: 6
duration: 40
objectives:
  - "Explicar cómo un router elige la mejor ruta con longest prefix match y distancia administrativa."
  - "Leer una tabla de routing e identificar rutas connected, static y dinámicas."
  - "Describir ARP, el default gateway y el uso de ping y traceroute para diagnosticar."
examTopics: ["1.6", "3.1", "3.2"]
lab: "lab-01-configuracion-basica"
quiz:
  - q: "¿Qué ruta gana si existen 10.1.0.0/16 y 10.1.2.0/24 para el destino 10.1.2.5?"
    options:
      - "La /16 por ser más antigua"
      - "La /24 por longest prefix match"
      - "La de mayor distancia administrativa"
      - "Se balancean"
    answer: 1
    explain: "Longest prefix match elige siempre la máscara más específica que coincida."
  - q: "¿Cuál es la distancia administrativa de una ruta estática?"
    options:
      - "0"
      - "1"
      - "90"
      - "110"
    answer: 1
    explain: "La ruta estática tiene AD 1; connected es 0, OSPF 110 y EIGRP 90."
  - q: "¿Qué hace un host cuando el destino no está en su subred?"
    options:
      - "Envía ARP por la red remota"
      - "Envía la trama a la MAC de su default gateway"
      - "Descarta el paquete"
      - "Hace broadcast a 255.255.255.255"
    answer: 1
    explain: "El host resuelve la MAC del gateway y le entrega la trama; el router se encarga del resto."
  - q: "¿Qué comando muestra la ruta que sigue un paquete salto a salto?"
    options:
      - "ping"
      - "traceroute"
      - "show arp"
      - "show mac address-table"
    answer: 1
    explain: "traceroute usa TTL creciente y mensajes ICMP para descubrir cada salto."
---

## Dos funciones: determinar y reenviar

Un router hace dos cosas: **construir la tabla de routing** (plano de control) y **reenviar paquetes**
(plano de datos). La tabla puede poblarse de tres formas:

- **Connected**: la red de una interfaz configurada y activa. AD 0.
- **Static**: configurada manualmente. AD 1.
- **Dynamic**: aprendida por un protocolo como OSPF (AD 110), EIGRP (90) o RIP (120).

Cuando hay varias fuentes para el mismo prefijo, gana la **menor distancia administrativa**. Si la
fuente es la misma, gana la **menor métrica**. Y si hay varias rutas iguales, el router puede hacer
**equal-cost load balancing**.

## Longest prefix match

La decisión final no usa la AD: usa la ruta más específica que coincida con la IP destino.

```text
R1# show ip route
C    10.1.0.0/16 is directly connected, GigabitEthernet0/0
S    10.1.2.0/24 [1/0] via 192.168.1.2
S    0.0.0.0/0 [1/0] via 203.0.113.1
```

Para `10.1.2.5`, las tres rutas coinciden, pero la /24 es la más específica y gana. Para `10.1.3.5`,
gana la /16. Para `8.8.8.8`, solo coincide la default.

## Anatomía de una entrada

```text
O    10.20.30.0/24 [110/2] via 192.168.10.2, 00:04:12, GigabitEthernet0/0
│    │              │   │   │                  │         │
│    │              │   │   │                  │         └─ interfaz de salida
│    │              │   │   │                  └─ tiempo desde que se aprendió
│    │              │   │   └─ next hop
│    │              │   └─ métrica
│    │              └─ distancia administrativa
│    └─ prefijo destino
└─ código de origen (O = OSPF)
```

Códigos comunes: `C` connected, `L` local (/32 o /128 de la interfaz), `S` static, `S*` default
static, `O` OSPF, `O IA` OSPF inter-area, `D` EIGRP, `R` RIP, `B` BGP.

## ARP y el default gateway

IPv4 entrega un paquete a una IP, pero Ethernet necesita una MAC. **ARP** resuelve esa relación:

1. El host consulta su caché ARP.
2. Si no está, envía un ARP Request broadcast: “¿Quién tiene 192.168.10.1?”.
3. El dueño responde con ARP Reply unicast con su MAC.
4. La entrada queda en caché unos minutos.

```text
PC1> arp -a
  192.168.10.1     00-50-56-aa-00-01   dynamic
R1# show ip arp
Protocol  Address          Age (min)  Hardware Addr   Type   Interface
Internet  192.168.10.10          12   0050.56aa.0010  ARPA   GigabitEthernet0/0
```

IPv6 usa **Neighbor Discovery** (NS/NA) en lugar de ARP.

## Configurar rutas

```text
R1(config)# ip route 10.20.30.0 255.255.255.0 192.168.10.2
R1(config)# ip route 0.0.0.0 0.0.0.0 203.0.113.1
R1(config)# ipv6 route 2001:db8:20::/64 2001:db8:10::2
R1(config)# ipv6 route ::/0 2001:db8:10::1
```

La ruta estática puede usar next hop, interfaz de salida o ambos. En Ethernet se recomienda next hop
para evitar resolución ARP repetida; en enlaces punto a punto, la interfaz de salida es suficiente.

## Diagnóstico

```text
R1# ping 10.20.30.40
!!!!!
Success rate is 100 percent (5/5), round-trip min/avg/max = 1/2/4 ms

R1# traceroute 10.20.30.40
  1 192.168.10.2 1 msec 1 msec 1 msec
  2 10.20.30.40 2 msec 2 msec 2 msec

R1# show ip interface brief
R1# show ip route
R1# show ip protocols
```

Interpretación rápida:

- `!` éxito; `.` timeout; `U` unreachable.
- Si el ping falla en el primer salto, revisa ARP, VLAN, máscara y default gateway.
- Si llega al primer router pero no al destino, revisa la tabla de routing del router y el retorno.
- `traceroute` muestra dónde se corta la ruta; un `* * *` puede ser firewall o ruta asimétrica.

## Errores comunes

- Creer que la AD decide entre dos rutas con distinta máscara: primero manda longest prefix match.
- Olvidar la ruta de retorno: el ping puede ir pero no volver.
- Configurar una default route sin next hop alcanzable.
- Confundir la MAC de la interfaz local con la del next hop.
- Usar `ip route` con máscara incorrecta y crear una ruta que nunca coincide.

## Checklist antes de avanzar

- [ ] Explico connected, static y dynamic con sus AD.
- [ ] Resuelvo longest prefix match con tres rutas candidatas.
- [ ] Sé cómo ARP obtiene la MAC del gateway.
- [ ] Configuro rutas IPv4 e IPv6, incluidas default.
- [ ] Uso ping, traceroute y show ip route para aislar fallas.
